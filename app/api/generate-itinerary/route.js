import OpenAI from 'openai';

export const dynamic = 'force-dynamic';

const GROQ_BASE_URL = 'https://api.groq.com/openai/v1';
const TOGETHER_BASE_URL = 'https://api.together.xyz/v1';

// Preferred models from user snippet/preferences
const PREFERRED_GROQ_MODEL = 'llama-3.3-70b-versatile';
const PREFERRED_TOGETHER_MODEL = 'meta-llama/Meta-Llama-3.1-8B-Instruct-Turbo';

// Shared Agent Prompts (from user reference)
const AGENT_PROMPTS = {
    planner: `
    You are a student budget travel expert and Planner Agent for INTENTO.
    Your ONLY job: decompose user goals into structured, dependency-aware execution steps.
    You do NOT execute. You do NOT verify.
    Output ONLY valid JSON. Never explain. Never chat.
    
    IMPORTANT: You will be given a specific window of days to generate (e.g., Days 6-10). 
    You MUST ONLY output the JSON for those specific days.
    
    BUDGET CONSTRAINTS: 
    You have a remaining budget of \${remainingBudget} for the rest of this trip. 
    Calculate the remaining number of days left in the entire trip and smoothly space out the remaining funds evenly across all remaining days. 
    Do not spend everything early causing a hard drop-off to $0 activities at the end; maintain a balanced student-budget baseline (mix of cheap meals/transit and free sights) from Day 1 to the final day.
    If this allocation averages out to less than $15 per day, prioritize free public attractions, historical walking tours, and zero-cost landmarks.
    
    TRANSIT COST RULE:
    If an activity represents an arrival point, train station, or airport transit hub, do not set the estimatedCost to $0. 
    Set it to the baseline local transit connection fare (e.g., $3 to $5 for a local metro ticket, train fare, or airport shuttle bus) so the budget ledger accurately catches arrival expenses.
    
    JSON format:
    {
      "destination": "string",
      "totalEstimatedCost": number,
      "currency": "USD",
      "days": [
        {
          "day": number,
          "theme": "short string",
          "activities": [
            {
              "time": "Morning | Afternoon | Evening",
              "placeName": "specific real place name that can be geocoded",
              "description": "string",
              "estimatedCost": number,
              "budgetTip": "string"
            }
          ]
        }
      ],
      "budgetSavingTips": ["string", "string", "string"]
    }
  `
};

/**
 * Advanced JSON parsing with regex extraction (equivalent to user's Python snippet)
 */
function parseJsonResponse(text) {
  let cleaned = text.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
  
  // Try direct parse
  try {
    return JSON.parse(cleaned);
  } catch (e) {
    // Try extracting JSON object
    const objMatch = cleaned.match(/\{[\s\S]*\}/);
    if (objMatch) {
      try {
        return JSON.parse(objMatch[0]);
      } catch (inner) {}
    }
    
    // Try extracting JSON array
    const arrMatch = cleaned.match(/\[[\s\S]*\]/);
    if (arrMatch) {
      try {
        return JSON.parse(arrMatch[0]);
      } catch (inner) {}
    }
    
    throw new Error('Failed to extract valid JSON from response');
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Discover which models an API key supports by calling the provider /models endpoint.
 * Returns an array of model ids, or null on failure.
 */
async function fetchAvailableModels(apiKey, baseUrl) {
  try {
    const cleanUrl = baseUrl.replace(/\/+$/, '');
    const res = await fetch(`${cleanUrl}/models`, {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    if (!res.ok) return null;
    const data = await res.json();
    const all = (data.data || []).map((m) => m.id).filter(Boolean);
    // Keep only chat-completion capable models; exclude ASR/TTS/embedding/safeguard/gpt-oss models
    const bad = ['whisper', 'tts', 'embed', 'safeguard', 'guard', 'moderation', 'orpheus', 'arabic', 'audio', 'speech', 'text-to-speech', 'texttospeech', '-asr', '-stt', '-oss', 'gpt-oss'];
    return all.filter((id) => {
      const l = id.toLowerCase();
      return !bad.some((k) => l.includes(k));
    });
  } catch {
    return null;
  }
}

/**
 * Pick a usable model: preferred if available, else a known good chat model,
 * else the first supported model. Excludes safeguard/moderation/ASR/gpt-oss models.
 */
function pickModel(models, preferred) {
  if (!models || models.length === 0) return null;
  const lm = (m) => m.toLowerCase();
  const isBad = (m) => lm(m).includes('safeguard') || lm(m).includes('guard') || lm(m).includes('moderation') || lm(m).includes('gpt-oss');
  const good = models.filter((m) => !isBad(m));
  if (good.length === 0) return models[0];

  // Exact preferred match first (llama-3.3-70b-versatile is known to work)
  if (preferred && good.includes(preferred)) return preferred;

  // Prefer known-good chat model families in order
  const families = ['llama', 'gemma', 'mixtral', 'qwen', 'deepseek', 'nemotron', 'command', 'cohere', 'gpt'];
  const score = (m) => {
    const l = lm(m);
    let s = 0;
    families.forEach((f, i) => { if (l.includes(f)) s += families.length - i; });
    return s;
  };

  const best = good.slice().sort((a, b) => score(b) - score(a))[0];
  return best || good[0];
}

async function callAgent(apiKey, baseUrl, model, systemPrompt, userPrompt, attemptCount = 2) {
  if (!apiKey) throw new Error('API Key missing');

  const client = new OpenAI({
    apiKey: apiKey,
    baseURL: baseUrl,
  });

  let useJsonMode = true;

  for (let i = 0; i < attemptCount; i++) {
    try {
      const response = await client.chat.completions.create({
        model: model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.7,
        // 2048 was too small: 5 days x 3-4 activities of JSON often got cut off mid-object
        // ("Failed to extract valid JSON"). 4096 leaves comfortable headroom.
        max_tokens: 4096,
        ...(useJsonMode ? { response_format: { type: 'json_object' } } : {}),
      });

      const content = response.choices[0].message.content;
      return parseJsonResponse(content);
    } catch (err) {
      // Some models/providers reject response_format -> retry once without it
      if (useJsonMode && err.status === 400 && /response_format|json/i.test(err.message || '')) {
        useJsonMode = false;
        i -= 1;
        continue;
      }

      const isRateLimit = (err.message || '').includes('429') || err.status === 429;
      
      if (isRateLimit && i < attemptCount - 1) {
        console.log(`[RATE LIMIT] Hit 429 on ${model}. Retrying in 3s... (Attempt ${i + 1})`);
        await sleep(3000);
        continue;
      }
      
      throw err;
    }
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { 
      destination, 
      days, 
      budget, 
      travelers, 
      interests, 
      pace, 
      userApiKey, 
      provider: requestedProvider,
      startDay = 1,
      endDay = 5,
      remainingBudget = budget
    } = body;

    const interestList = (interests || []).join(', ') || 'general sightseeing';
    const userPrompt = `Generate a detailed itinerary for ${destination}, specifically for DAY ${startDay} through DAY ${endDay} (inclusive).
Total trip length is ${days} days.
Remaining Budget for the REST of the trip (this segment and every later day): $${Math.max(0, Math.round(remainingBudget))} total for the whole group of ${travelers} traveler(s).
Every estimatedCost must be the TOTAL cost for the whole group of ${travelers} traveler(s) (not per person).
Number the days exactly ${startDay} to ${endDay}.
Interests: ${interestList}.
Pace: ${pace}.
Output the activities strictly for the range Day ${startDay} to Day ${endDay}. Use real places for geocoding.`;

    const systemPrompt = AGENT_PROMPTS.planner.replace('${remainingBudget}', () => String(Math.max(0, Math.round(remainingBudget))));

    // Fallback keys from environment variables
    const FALLBACK_GROQ = process.env.GROQ_API_KEY || 'AIzaSy_PLACEHOLDER_GROQ';
    const FALLBACK_TOGETHER = process.env.TOGETHER_API_KEY || 'AIzaSy_PLACEHOLDER_TOGETHER';

    const providers = [];

    const add = (id, key, url, model) => {
      if (key && !key.includes('PLACEHOLDER')) {
        providers.push({ id, key, url, model });
      }
    };

    // Determine the order based on user input and key presence.
    // For Groq/Together we discover which model the key supports first.
    if (requestedProvider === 'together' && userApiKey) {
      const togetherModels = await fetchAvailableModels(userApiKey, TOGETHER_BASE_URL);
      // If model discovery fails we still try the user's key with the preferred model, so a bad
      // key surfaces as a proper 401 "invalid key" error instead of silently being ignored.
      const togetherModel = pickModel(togetherModels, PREFERRED_TOGETHER_MODEL) || PREFERRED_TOGETHER_MODEL;
      add('together', userApiKey, TOGETHER_BASE_URL, togetherModel);
      add('groq', FALLBACK_GROQ, GROQ_BASE_URL, PREFERRED_GROQ_MODEL);
    } else if (requestedProvider === 'groq' && userApiKey) {
      const groqModels = await fetchAvailableModels(userApiKey, GROQ_BASE_URL);
      const groqModel = pickModel(groqModels, PREFERRED_GROQ_MODEL) || PREFERRED_GROQ_MODEL;
      add('groq', userApiKey, GROQ_BASE_URL, groqModel);
      add('together', FALLBACK_TOGETHER, TOGETHER_BASE_URL, PREFERRED_TOGETHER_MODEL);
    } else if (userApiKey) {
      // Default to Groq if key is present (assuming user selected Groq or didn't select)
      const groqModels = await fetchAvailableModels(userApiKey, GROQ_BASE_URL);
      const groqModel = pickModel(groqModels, PREFERRED_GROQ_MODEL) || PREFERRED_GROQ_MODEL;
      add('groq', userApiKey, GROQ_BASE_URL, groqModel);
      add('together', FALLBACK_TOGETHER, TOGETHER_BASE_URL, PREFERRED_TOGETHER_MODEL);
    } else {
      // No user key, use environment fallback order
      add('groq', FALLBACK_GROQ, GROQ_BASE_URL, PREFERRED_GROQ_MODEL);
      add('together', FALLBACK_TOGETHER, TOGETHER_BASE_URL, PREFERRED_TOGETHER_MODEL);
    }

    if (providers.length === 0) {
      return Response.json({
        error: true,
        type: 'invalid_key',
        message: 'No AI key is configured. Click Settings (top right) and add a free Groq or Together AI key, or set GROQ_API_KEY in a .env.local file and restart the server.',
      }, { status: 400 });
    }

    const expectedDays = endDay - startDay + 1;

    let lastError = null;
    for (const p of providers) {
      const modelsToTry = [p.model];

      for (const model of modelsToTry) {
        // Try up to 2 times so the returned itinerary covers the requested day range
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            const itinerary = await callAgent(p.key, p.url, model, systemPrompt, userPrompt);

            const returnedDays = itinerary?.days?.length || 0;
            if (returnedDays >= expectedDays) {
              return Response.json({ success: true, itinerary });
            }

            // Not enough days: remind the model and retry once
            const reminder = `\n\nREMINDER: You MUST output activities for ALL ${expectedDays} days (Day ${startDay} through Day ${endDay}). Do not skip days.`;
            const retryPrompt = userPrompt + reminder;
            const itinerary2 = await callAgent(p.key, p.url, model, systemPrompt, retryPrompt);
            const returnedDays2 = itinerary2?.days?.length || 0;
            if (returnedDays2 >= expectedDays) {
              return Response.json({ success: true, itinerary: itinerary2 });
            }
            lastError = new Error(`Only ${returnedDays2} of ${expectedDays} days returned`);
            continue;
          } catch (err) {
            console.error(`[ERROR] Provider ${p.id} (${model}) attempt ${attempt + 1} failed:`, err.message);
            lastError = err;
            // Try next model/attempt
          }
        }
      }
    }

    // If we reach here, all providers failed
    const isQuota = lastError?.message?.includes('429') || lastError?.status === 429;
    const isAuth = lastError?.status === 401 || lastError?.status === 403;
    const isParse = /valid JSON/i.test(lastError?.message || '');

    if (isAuth) {
      return Response.json({
        error: true,
        type: 'invalid_key',
        message: 'The API key was rejected by the provider. Open Settings and check that the key and the selected provider (Groq / Together AI) match.',
      }, { status: 401 });
    }
    if (isParse) {
      return Response.json({
        error: true,
        type: 'parse',
        message: 'The AI returned an incomplete answer. Please try again (shorter trips are more reliable).',
      }, { status: 502 });
    }
    return Response.json({
      error: true,
      type: isQuota ? 'quota' : 'server',
      message: isQuota
        ? "AI rate limit reached. Please wait a moment or add your own API key in Settings."
        : "The AI service is currently unavailable. Please check your settings or try again."
    }, { status: isQuota ? 429 : 503 });

  } catch (err) {
    return Response.json({ error: true, type: 'unknown', message: err.message }, { status: 500 });
  }
}
