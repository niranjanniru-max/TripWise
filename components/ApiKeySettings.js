'use client';

import { useState, useEffect } from 'react';
import { Settings, X, Eye, EyeOff, ChevronDown, Check } from 'lucide-react';

const LS_KEY = 'tripwise_ai_config';

export default function ApiKeySettings() {
  const [open, setOpen] = useState(false);
  const [config, setConfig] = useState({ provider: 'groq', key: '' });
  const [saved, setSaved] = useState({ provider: 'groq', key: '' });
  const [show, setShow] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(LS_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        setConfig(parsed);
        setSaved(parsed);
      }
    } catch {
      // corrupted / blocked storage: fall back to defaults instead of crashing the page
      localStorage.removeItem(LS_KEY);
    }
  }, []);

  function handleSave() {
    localStorage.setItem(LS_KEY, JSON.stringify(config));
    setSaved(config);
    setOpen(false);
  }

  function handleClear() {
    localStorage.removeItem(LS_KEY);
    const defaults = { provider: 'groq', key: '' };
    setSaved(defaults);
    setConfig(defaults);
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 text-sm text-midnight/60 hover:text-harbor transition-colors py-1 px-2 rounded-lg hover:bg-harbor/5"
        title="API Key Settings"
      >
        <Settings size={16} />
        <span>Settings</span>
        {saved.key && (
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-moss ml-0.5" />
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-10 z-50 w-96 bg-white rounded-2xl shadow-2xl border border-black/5 p-5 animate-in fade-in zoom-in duration-200">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-heading font-semibold text-midnight text-lg">AI Provider Settings</h3>
            <button onClick={() => setOpen(false)} className="text-midnight/40 hover:text-midnight">
              <X size={18} />
            </button>
          </div>

          <div className="space-y-4">
            {/* Provider Selection */}
            <div>
              <label className="block text-xs font-heading font-semibold text-midnight/50 uppercase tracking-wider mb-1.5">
                Select Provider
              </label>
              <div className="relative">
                <select
                  value={config.provider}
                  onChange={(e) => setConfig({ ...config, provider: e.target.value })}
                  className="w-full appearance-none border border-midnight/15 rounded-xl px-4 py-2.5 text-sm bg-fog focus:outline-none focus:ring-2 focus:ring-harbor/40 cursor-pointer"
                >
                  <option value="groq">Groq</option>
                  <option value="together">Together AI</option>
                </select>
                <ChevronDown size={14} className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-midnight/40" />
              </div>
            </div>

            {/* API Key */}
            <div>
              <label className="block text-xs font-heading font-semibold text-midnight/50 uppercase tracking-wider mb-1.5">
                API Key
              </label>
              <div className="relative">
                <input
                  type={show ? 'text' : 'password'}
                  value={config.key}
                  onChange={(e) => setConfig({ ...config, key: e.target.value.trim() })}
                  placeholder={config.provider === 'groq' ? 'gsk_...' : 'Key...'}
                  className="w-full border border-midnight/15 rounded-xl px-4 py-2.5 pr-10 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-harbor/40 bg-fog"
                />
                <button
                  type="button"
                  onClick={() => setShow((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-midnight/40 hover:text-midnight"
                >
                  {show ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <p className="text-[11px] text-midnight/60 leading-relaxed bg-harbor/5 border border-harbor/10 rounded-xl p-3">
              Get a free key at{' '}
              <a
                href={config.provider === 'groq' ? 'https://console.groq.com' : 'https://api.together.xyz'}
                target="_blank"
                rel="noopener noreferrer"
                className="text-harbor font-semibold underline underline-offset-2"
              >
                {config.provider === 'groq' ? 'console.groq.com' : 'api.together.xyz'}
              </a>{' '}
              — your key stays entirely in your browser. We never store it.
            </p>

            <div className="flex gap-2 pt-1">
              <button
                onClick={handleSave}
                className="flex-1 bg-harbor text-white rounded-xl px-4 py-2.5 text-sm font-heading font-semibold hover:bg-harbor/90 transition-all shadow-md shadow-harbor/10 active:scale-[0.98]"
              >
                Save Settings
              </button>
              {saved.key && (
                <button
                  onClick={handleClear}
                  className="px-4 py-2.5 text-sm text-sunset border border-sunset/20 rounded-xl hover:bg-sunset/5 transition-colors font-medium"
                >
                  Clear
                </button>
              )}
            </div>

            {saved.key && (
              <p className="text-[10px] text-moss font-medium flex items-center gap-1">
                <Check size={14} className="text-moss" />
                Using custom {saved.provider === 'groq' ? 'Groq' : 'Together'} key
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Retrieves the saved provider and key from localStorage
 */
export function getSavedAiConfig() {
  if (typeof window === 'undefined') return { provider: 'groq', key: '' };
  const stored = localStorage.getItem(LS_KEY);
  if (!stored) return { provider: 'groq', key: '' };
  try {
    return JSON.parse(stored);
  } catch {
    return { provider: 'groq', key: '' };
  }
}
