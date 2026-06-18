import OpenAI from 'openai';

export const dynamic = 'force-dynamic';

const GROQ_BASE_URL = 'https://api.groq.com/openai/v1';
const TOGETHER_BASE_URL = 'https://api.together.xyz/v1';

// Models from user snippet/preferences
const GROQ_MODEL = 'llama-3.3-70b-versatile'; 
const TOGETHER_MODEL = 'meta-llama/Meta-Llama-3.1-8B-Instruct-Turbo';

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

async function callAgent(apiKey, baseUrl, model, systemPrompt, userPrompt, attemptCount = 2) {
  if (!apiKey) throw new Error('API Key missing');

  const client = new OpenAI({
    apiKey: apiKey,
    baseURL: baseUrl,
  });

  for (let i = 0; i < attemptCount; i++) {
    try {
      const response = await client.chat.completions.create({
        model: model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.7,
        max_tokens: 2048, // Increased for safety
        response_format: { type: 'json_object' },
      });
      
      const content = response.choices[0].message.content;
      return parseJsonResponse(content);
    } catch (err) {
      const isRateLimit = err.message.includes('429') || err.status === 429;
      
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
Remaining Budget: $${remainingBudget} for ${travelers} people for this segment.
Interests: ${interestList}.
Pace: ${pace}.
Output the activities strictly for the range Day ${startDay} to Day ${endDay}. Use real places for geocoding.`;

    const systemPrompt = AGENT_PROMPTS.planner.replace('${remainingBudget}', remainingBudget);

    // Fallback keys from environment variables
    const FALLBACK_GROQ = process.env.GROQ_API_KEY || 'AIzaSy_PLACEHOLDER_GROQ';
    const FALLBACK_TOGETHER = process.env.TOGETHER_API_KEY || 'AIzaSy_PLACEHOLDER_TOGETHER';

    // Provider logic: prioritize user's choice and key, but fallback to whichever works
    const providers = [];
    
    // Determine the order based on user input and key presence
    if (requestedProvider === 'together' && userApiKey) {
      providers.push({ id: 'together', key: userApiKey, url: TOGETHER_BASE_URL, model: TOGETHER_MODEL });
      providers.push({ id: 'groq', key: FALLBACK_GROQ, url: GROQ_BASE_URL, model: GROQ_MODEL });
    } else if (userApiKey) {
      // Default to Groq if key is present (assuming user selected Groq or didn't select)
      providers.push({ id: 'groq', key: userApiKey, url: GROQ_BASE_URL, model: GROQ_MODEL });
      providers.push({ id: 'together', key: FALLBACK_TOGETHER, url: TOGETHER_BASE_URL, model: TOGETHER_MODEL });
    } else {
      // No user key, use environment fallback order
      providers.push({ id: 'groq', key: FALLBACK_GROQ, url: GROQ_BASE_URL, model: GROQ_MODEL });
      providers.push({ id: 'together', key: FALLBACK_TOGETHER, url: TOGETHER_BASE_URL, model: TOGETHER_MODEL });
    }

    let lastError = null;
    for (const p of providers) {
      if (!p.key || p.key.includes('PLACEHOLDER')) {
        console.log(`Skipping ${p.id} - no key available.`);
        continue;
      }
      
      try {
        const itinerary = await callAgent(p.key, p.url, p.model, systemPrompt, userPrompt);
        return Response.json({ success: true, itinerary });
      } catch (err) {
        console.error(`[ERROR] Provider ${p.id} failed:`, err.message);
        lastError = err;
        // Proceed to next provider loop
      }
    }

    // If we reach here, both providers failed
    const isQuota = lastError?.message?.includes('429') || lastError?.status === 429;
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
