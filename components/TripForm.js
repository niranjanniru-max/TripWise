'use client';

import { 
  Utensils, 
  Landmark, 
  Leaf, 
  Moon, 
  ShoppingBag, 
  Mountain, 
  Plane, 
  Search 
} from 'lucide-react';

const INTERESTS = [
  { id: 'food', label: 'Food', icon: <Utensils size={14} /> },
  { id: 'culture', label: 'Culture', icon: <Landmark size={14} /> },
  { id: 'nature', label: 'Nature', icon: <Leaf size={14} /> },
  { id: 'nightlife', label: 'Nightlife', icon: <Moon size={14} /> },
  { id: 'shopping', label: 'Shopping', icon: <ShoppingBag size={14} /> },
  { id: 'adventure', label: 'Adventure', icon: <Mountain size={14} /> },
];

const PACE_OPTIONS = [
  { value: 'Relaxed', label: 'Relaxed', desc: 'Fewer activities, more time per spot' },
  { value: 'Balanced', label: 'Balanced', desc: 'Mix of busy and easy days' },
  { value: 'Packed', label: 'Packed', desc: 'Maximum sights & activities' },
];

export default function TripForm({ onSubmit, loading }) {
  function handleSubmit(e) {
    e.preventDefault();
    const fd = new FormData(e.target);
    const interests = INTERESTS.map((i) => i.id).filter((id) => fd.get(id) === 'on');
    onSubmit({
      destination: fd.get('destination'),
      days: parseInt(fd.get('days'), 10),
      budget: parseFloat(fd.get('budget')),
      travelers: parseInt(fd.get('travelers'), 10),
      interests,
      pace: fd.get('pace'),
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {/* Destination & length */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-xs font-heading font-bold text-midnight/50 uppercase tracking-widest mb-2">
            Destination
          </label>
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-midnight/30" size={18} />
            <input
              name="destination"
              type="text"
              required
              placeholder="Paris, Tokyo, Barcelona…"
              className="w-full border border-midnight/10 rounded-2xl pl-12 pr-4 py-4 text-sm bg-fog focus:outline-none focus:ring-2 focus:ring-harbor/30 placeholder:text-midnight/20 font-medium transition-all"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-heading font-bold text-midnight/50 uppercase tracking-widest mb-2">
            Trip Length (days)
          </label>
          <input
            name="days"
            type="number"
            min="1"
            max="30"
            required
            defaultValue="5"
            className="w-full border border-midnight/10 rounded-2xl px-5 py-4 text-sm bg-fog focus:outline-none focus:ring-2 focus:ring-harbor/30 font-medium transition-all"
          />
        </div>
      </div>

      {/* Budget & travelers */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-xs font-heading font-bold text-midnight/50 uppercase tracking-widest mb-2">
            Total Budget (USD)
          </label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-midnight/30 font-mono text-sm leading-none">$</span>
            <input
              name="budget"
              type="number"
              min="50"
              required
              defaultValue="1000"
              className="w-full border border-midnight/10 rounded-2xl pl-8 pr-4 py-4 text-sm font-mono bg-fog focus:outline-none focus:ring-2 focus:ring-harbor/30 transition-all font-medium"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-heading font-bold text-midnight/50 uppercase tracking-widest mb-2">
            Number of Travelers
          </label>
          <input
            name="travelers"
            type="number"
            min="1"
            max="20"
            required
            defaultValue="2"
            className="w-full border border-midnight/10 rounded-2xl px-5 py-4 text-sm bg-fog focus:outline-none focus:ring-2 focus:ring-harbor/30 font-medium transition-all"
          />
        </div>
      </div>

      {/* Interests */}
      <div>
        <label className="block text-xs font-heading font-bold text-midnight/50 uppercase tracking-widest mb-3">
          Select Interests
        </label>
        <div className="flex flex-wrap gap-2.5">
          {INTERESTS.map((interest) => (
            <label
              key={interest.id}
              className="flex items-center cursor-pointer group"
            >
              <input
                type="checkbox"
                name={interest.id}
                defaultChecked={['food', 'culture'].includes(interest.id)}
                className="peer hidden"
              />
              <span className="flex items-center gap-2 px-4 py-2 rounded-xl border border-midnight/10 text-sm text-midnight/60 bg-white transition-all peer-checked:bg-harbor peer-checked:text-white peer-checked:border-harbor hover:border-harbor/40 select-none font-medium">
                {interest.icon}
                {interest.label}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Travel pace */}
      <div>
        <label className="block text-xs font-heading font-bold text-midnight/50 uppercase tracking-widest mb-3">
          Travel Pace
        </label>
        <div className="grid grid-cols-3 gap-4">
          {PACE_OPTIONS.map((p, i) => (
            <label key={p.value} className="cursor-pointer group">
              <input
                type="radio"
                name="pace"
                value={p.value}
                defaultChecked={i === 1}
                className="peer hidden"
              />
              <div className="border border-midnight/10 rounded-2xl p-4 bg-white text-center transition-all peer-checked:border-harbor peer-checked:bg-harbor/5 hover:border-harbor/40 h-full flex flex-col justify-center">
                <div className="font-heading font-bold text-sm text-midnight">{p.label}</div>
                <div className="text-[10px] text-midnight/40 mt-1 leading-tight">{p.desc}</div>
              </div>
            </label>
          ))}
        </div>
      </div>

      {/* Submit */}
      <button
        type="submit"
        disabled={loading}
        className="w-full bg-sunset text-white font-heading font-bold py-5 rounded-3xl text-lg hover:bg-sunset/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-xl shadow-sunset/10 hover:shadow-sunset/20 hover:scale-[1.01] active:scale-[0.99] flex items-center justify-center gap-3"
      >
        {loading ? (
          <>
            <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            Generating Itinerary…
          </>
        ) : (
          <>
            <Plane size={24} />
            Generate Itinerary
          </>
        )}
      </button>
    </form>
  );
}
