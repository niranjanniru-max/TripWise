'use client';

import { Clock, MapPin, DollarSign, Lightbulb } from 'lucide-react';

const TIME_COLORS = {
  Morning: 'bg-compass/20 text-compass',
  Afternoon: 'bg-harbor/15 text-harbor',
  Evening: 'bg-harbor/30 text-harbor',
};

export default function ItineraryCard({ day, index, places = [] }) {
  const placeImage = (placeName) => {
    const p = places.find((pl) => pl.placeName === placeName);
    return p?.imageUrl || null;
  };
  return (
    <div className="boarding-pass flex flex-col">
      {/* Stub header */}
      <div className="flex items-center gap-0">
        {/* Left stub */}
        <div className="bg-harbor text-white flex flex-col items-center justify-center px-6 py-5 min-w-[88px] gap-1 rounded-l-2xl">
          <span className="font-heading font-bold text-3xl text-compass leading-none">
            {String(day.day).padStart(2, '0')}
          </span>
          <span className="text-xs text-white/70 font-body uppercase tracking-widest">DAY</span>
        </div>

        {/* Perforation notches */}
        <div className="relative self-stretch flex flex-col justify-between" style={{ width: 20 }}>
          {/* semicircle top */}
          <div className="w-5 h-2.5 bg-fog rounded-b-full border-b border-r border-l border-black/5 -mt-px" />
          {/* dashed line */}
          <div
            className="flex-1 border-l-2 border-dashed border-black/15 mx-auto"
            style={{ width: 0 }}
          />
          {/* semicircle bottom */}
          <div className="w-5 h-2.5 bg-fog rounded-t-full border-t border-r border-l border-black/5 -mb-px" />
        </div>

        {/* Theme */}
        <div className="flex-1 px-5 py-5">
          <div className="text-xs text-midnight/40 font-body uppercase tracking-widest mb-0.5 font-bold">
            Theme
          </div>
          <h3 className="font-heading font-semibold text-midnight text-lg leading-tight">
            {day.theme}
          </h3>
        </div>
      </div>

      {/* Perforation line */}
      <div className="perforation-line" />

      {/* Activities */}
      <div className="px-6 py-6 space-y-8">
        {day.activities.map((act, i) => (
          <div key={i} className="relative pl-6 border-l-2 border-harbor/10 last:border-l-0 pb-2">
            {/* Timeline Dot */}
            <div className="absolute -left-[9px] top-0 w-4 h-4 rounded-full bg-white border-2 border-harbor" />
            
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 flex-wrap">
                  <span
                    className={`text-[10px] px-3 py-1 rounded-lg font-heading font-black uppercase tracking-widest ${
                      TIME_COLORS[act.time] || 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {act.time}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <MapPin size={14} className="text-harbor" />
                    <span className="font-heading font-bold text-midnight text-base">{act.placeName}</span>
                  </div>
                </div>
                <span className="cost-display text-sm font-bold text-moss bg-moss/5 px-2 py-1 rounded-lg border border-moss/10 whitespace-nowrap shrink-0">
                  ${act.estimatedCost}
                </span>
              </div>

              <div className="bg-fog/50 rounded-2xl p-4 border border-midnight/5">
                {placeImage(act.placeName) && (
                  <img
                    src={placeImage(act.placeName)}
                    alt={act.placeName}
                    className="w-full h-32 object-cover rounded-xl mb-3"
                  />
                )}
                <p className="text-sm text-midnight/70 leading-relaxed font-body font-medium">{act.description}</p>
                
                {act.budgetTip && (
                  <div className="flex items-start gap-2 bg-compass/5 rounded-xl px-4 py-3 mt-3 border border-compass/10">
                    <Lightbulb size={14} className="text-compass shrink-0 mt-0.5" />
                    <p className="text-xs text-midnight/80 font-medium italic">{act.budgetTip}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
