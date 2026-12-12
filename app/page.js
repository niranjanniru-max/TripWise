'use client';

import { useState, useCallback, useRef } from 'react';
import { 
  Compass, 
  Plane, 
  Map as MapIcon, 
  Calendar, 
  DollarSign, 
  Backpack, 
  Download, 
  Sparkles,
  Info
} from 'lucide-react';
import TripForm from '@/components/TripForm';
import ItineraryCard from '@/components/ItineraryCard';
import ApiKeySettings from '@/components/ApiKeySettings';
import DeveloperModal from '@/components/DeveloperModal';
import ErrorBanner from '@/components/ErrorBanner';
import MapView from '@/components/MapView';
import { ItinerarySkeleton, MapSkeleton } from '@/components/Skeletons';
import { geocodeItinerary } from '@/lib/geocode';
import { getSavedAiConfig } from '@/components/ApiKeySettings';

export default function HomePage() {
  const [loading, setLoading] = useState(false);
  const [geocoding, setGeocoding] = useState(false);
  const [error, setError] = useState(null);
  const [itinerary, setItinerary] = useState(null);
  const [places, setPlaces] = useState([]);
  const [geocodeError, setGeocodeError] = useState(null);
  const [activeDay, setActiveDay] = useState(1);
  const [progress, setProgress] = useState(null); // { from, to, total } while the AI is generating
  const [geoProgress, setGeoProgress] = useState({ done: 0, total: 0 });
  const [isDevModalOpen, setIsDevModalOpen] = useState(false);
  const itineraryRef = useRef(null);
  const skeletonRef = useRef(null);
  const fullItineraryRef = useRef(null); // Ref for hidden printable view
  
  // Use a ref to track loading state synchronously to prevent rapid double-clicks
  const isRequesting = useRef(false);

  const handleSubmit = useCallback(async (formData) => {
    const { provider, key: userApiKey } = getSavedAiConfig();
    
    // -------------------------------------------------------------------------
    // UNIFIED INPUT DEPENDENCY GUARDRAIL
    // -------------------------------------------------------------------------
    
    // 1. Clean and validate destination input string
    const targetDestination = formData.destination?.trim();
    if (!targetDestination) {
      alert("Please enter a valid travel destination to begin planning.");
      return;
    }

    // 2. Parse numbers cleanly to absolute mathematical types
    const days = parseInt(formData.days, 10);
    const budget = parseFloat(formData.budget);
    const travelers = parseInt(formData.travelers, 10);

    // 3. Prevent zero, negative, or blank inputs
    if (isNaN(days) || days <= 0 || isNaN(budget) || budget <= 0 || isNaN(travelers) || travelers <= 0) {
      alert("Input Error: Trip Length, Total Budget, and Number of Travelers must be real positive numbers greater than zero.");
      return;
    }

    // 4. Enforce strict platform structural boundary constraints
    if (days > 30) {
      alert("Trip length is restricted to a maximum cap of 30 days for processing stability.");
      return;
    }
    if (travelers > 20) {
      alert("Group size is restricted to a maximum of 20 travelers per itinerary request.");
      return;
    }

    // 5. CRITICAL: Evaluate Interconnected Input Dependency (Survival Baseline Math)
    const budgetPerPersonPerDay = budget / (travelers * days);
    if (budgetPerPersonPerDay < 10.00) {
      alert(`Budget Constraint Mismatch: Your parameters break down to exactly $${budgetPerPersonPerDay.toFixed(2)} per person, per day. Even on a strict student budget, it is impossible to plan safe transit, meals, and activities below a baseline floor of $10.00/day per person. 

Please adjust your parameters by either:
• Increasing the total budget amount
• Shortening the trip duration length
• Reducing the number of travelers in the group`);
      return;
    }

    if (isRequesting.current) return;
    
    isRequesting.current = true;
    setLoading(true);
    setError(null);
    setItinerary(null);
    setPlaces([]);
    setGeocodeError(null);
    setActiveDay(1);
    setProgress({ from: 1, to: Math.min(5, days), total: days });
    setTimeout(() => {
      skeletonRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);

    const totalDays = days;
    const chunkSize = 5;
    let combinedDays = [];
    let budgetSavingTips = [];
    let destination = targetDestination;
    let currentRemainingBudget = budget;

    try {
      for (let startDay = 1; startDay <= totalDays; startDay += chunkSize) {
        const endDay = Math.min(startDay + chunkSize - 1, totalDays);
        setProgress({ from: startDay, to: endDay, total: totalDays });

        const res = await fetch('/api/generate-itinerary', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            ...formData, 
            userApiKey,
            provider,
            startDay,
            endDay,
            remainingBudget: currentRemainingBudget
          }),
        });

        const json = await res.json();

        if (json.error || !json.itinerary) {
          setError({
            type: json.type || 'unknown',
            message: json.message || 'Something went wrong while generating the itinerary.',
          });
          setLoading(false);
          setProgress(null);
          isRequesting.current = false;
          return;
        }

        // BUG FIX: the AI often restarts day numbering at 1 for every 5-day chunk (giving
        // duplicate "Day 1, Day 2…" tabs that select several cards at once), may send more days
        // than asked, and may return costs as strings. Normalise everything here.
        const wantedDays = endDay - startDay + 1;
        const newDays = (json.itinerary.days || []).slice(0, wantedDays).map((d, i) => ({
          ...d,
          day: startDay + i,
          activities: (Array.isArray(d.activities) ? d.activities : []).map((act) => ({
            ...act,
            estimatedCost: Number(act.estimatedCost) || 0,
          })),
        }));
        combinedDays = [...combinedDays, ...newDays];

        // Calculate costs from returned chunk and subtract from budget
        const chunkCost = newDays.reduce((sum, day) => {
          return sum + day.activities.reduce((daySum, act) => daySum + act.estimatedCost, 0);
        }, 0);
        currentRemainingBudget -= chunkCost;

        if (json.itinerary.budgetSavingTips) {
          budgetSavingTips = [...new Set([...budgetSavingTips, ...json.itinerary.budgetSavingTips])];
        }
        destination = json.itinerary.destination || destination;

        // Respect free-tier limits with a 300ms delay between chunks
        if (endDay < totalDays) {
          await new Promise(resolve => setTimeout(resolve, 300));
        }
      }

      const finalItinerary = {
        destination,
        days: combinedDays,
        budgetSavingTips,
        budget: formData.budget
      };

      setItinerary(finalItinerary);
      setLoading(false);
      setProgress(null);
      isRequesting.current = false;

      // Scroll to results
      setTimeout(() => {
        itineraryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);

      // Geocode places sequentially (don't block render)
      setGeocoding(true);
      setGeocodeError(null);
      setGeoProgress({ done: 0, total: 0 });
      try {
        // onProgress lets pins appear on the map one by one instead of after the whole list
        const geocoded = await geocodeItinerary(finalItinerary, (soFar, done, total) => {
          setPlaces(soFar);
          setGeoProgress({ done, total });
        });
        setPlaces(geocoded);
        if (geocoded.length === 0) {
          setGeocodeError('No locations could be mapped for this destination.');
        }
      } catch (err) {
        console.error('[GEOCODE ERROR]', err.message);
        setGeocodeError('Map lookup failed. Check your internet connection.');
      } finally {
        setGeocoding(false);
      }
    } catch (err) {
      setError({
        type: 'network',
        message: "Couldn't reach the AI service. Check your internet connection and try again.",
      });
      setLoading(false);
      setProgress(null);
      isRequesting.current = false;
    }
  }, []);

  // Retry geocoding for the last generated itinerary
  const retryGeocode = useCallback(async () => {
    if (!itinerary) return;
    setGeocoding(true);
    setGeocodeError(null);
    setGeoProgress({ done: 0, total: 0 });
    try {
      const geocoded = await geocodeItinerary(itinerary, (soFar, done, total) => {
        setPlaces(soFar);
        setGeoProgress({ done, total });
      });
      setPlaces(geocoded);
      if (geocoded.length === 0) {
        setGeocodeError('No locations could be mapped for this destination.');
      }
    } catch (err) {
      console.error('[GEOCODE RETRY ERROR]', err.message);
      setGeocodeError('Map lookup failed. Check your internet connection.');
    } finally {
      setGeocoding(false);
    }
  }, [itinerary]);

  const handleDownloadPDF = useCallback(async () => {
    // Ensure we have the full hidden view ref
    if (!fullItineraryRef.current) return;

    const { default: html2canvas } = await import('html2canvas-pro');
    const { jsPDF } = await import('jspdf');

    // FIX PDF UI GLITCH: Wrap container in absolute hidden utility wrapper
    const container = fullItineraryRef.current;
    container.style.display = 'block';
    container.style.position = 'absolute';
    container.style.left = '-9999px';
    container.style.top = '0';
    container.style.visibility = 'hidden';
    container.style.pointerEvents = 'none';
    container.style.overflow = 'visible';
    container.style.width = '1024px';
    container.style.backgroundColor = '#F6F5F1';

    try {
      const canvas = await html2canvas(container, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#F6F5F1',
        logging: false,
        onclone: (clonedDoc) => {
          const all = clonedDoc.querySelectorAll('*');
          all.forEach(node => {
            node.style.transition = 'none';
            node.style.animation = 'none';
            node.style.boxShadow = 'none';
            node.style.visibility = 'visible'; // Ensure visibility within the capture
          });
        }
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.7); // COMPRESSION: Use JPEG with 0.7 quality
      const pdf = new jsPDF({ 
        orientation: 'portrait', 
        unit: 'px', 
        format: 'a4',
        compress: true // COMPRESSION: Enable jsPDF internal compression
      });
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

      let position = 0;
      const pageHeight = pdf.internal.pageSize.getHeight();

      while (position < pdfHeight) {
        if (position > 0) pdf.addPage();
        pdf.addImage(imgData, 'JPEG', 0, -position, pdfWidth, pdfHeight, undefined, 'FAST');
        position += pageHeight;
      }

      pdf.save(`TripWise-${itinerary?.destination || 'itinerary'}.pdf`);
    } catch (pdfErr) {
      console.error('PDF Generation Error:', pdfErr);
      alert("There was an issue generating your PDF. Please try again or take a screenshot.");
    } finally {
      container.style.display = 'none';
    }
  }, [itinerary]);

  // FIXED CALCULATION: Reduce over all activities to get real total cost
  const calculatedTotalCost = itinerary?.days?.reduce((sum, day) => {
    return sum + (day.activities?.reduce((daySum, act) => daySum + (act.estimatedCost || 0), 0) || 0);
  }, 0) || 0;

  const isOverBudget = calculatedTotalCost > (itinerary?.budget || Infinity);

  return (
    <div className="min-h-screen bg-fog font-body">
      {/* Nav */}
      <nav className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-midnight/5 shadow-sm">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5 group cursor-default">
            <div className="bg-harbor p-2 rounded-xl text-white">
              <Compass size={24} className="group-hover:rotate-45 transition-transform duration-500" />
            </div>
            <div>
              <span className="font-heading font-bold text-harbor text-xl leading-none">TripWise</span>
              <span className="block text-[10px] text-midnight/40 font-bold uppercase tracking-tighter">Student Planner</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsDevModalOpen(true)}
              className="p-2 rounded-xl text-midnight/40 hover:text-harbor hover:bg-harbor/5 transition-all group"
              title="About Developer"
            >
              <Info size={22} className="group-hover:scale-110 transition-transform" />
            </button>
            <DeveloperModal isOpen={isDevModalOpen} onClose={() => setIsDevModalOpen(false)} />
            <ApiKeySettings />
          </div>
        </div>
      </nav>

      {/* Hero */}
      <div className="bg-gradient-to-br from-harbor to-midnight text-white py-16 px-4">
        <div className="max-w-3xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-white/10 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest mb-6 backdrop-blur-sm border border-white/10">
            <Sparkles size={12} className="text-compass" />
            AI-Powered & Free Forever
          </div>
          <h1 className="font-heading font-bold text-4xl md:text-6xl mb-4 leading-tight">
            Design Your Perfect<br />
            Adventure <span className="text-compass underline decoration-sunset/30">on a Budget</span>
          </h1>
          <p className="text-white/70 text-lg max-w-xl mx-auto font-medium">
            Smart itineraries, interactive maps, and student-first saving tips. Just enter your destination and go.
          </p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-12 -mt-8">
        {/* Form card */}
        <div className="bg-white rounded-[2.5rem] shadow-2xl border border-midnight/5 p-8 md:p-12 mb-12">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-1.5 h-8 bg-sunset rounded-full" />
            <h2 className="font-heading font-bold text-3xl text-midnight">Trip Details</h2>
          </div>
          <ErrorBanner error={error} onDismiss={() => setError(null)} />
          <TripForm onSubmit={handleSubmit} loading={loading} />
        </div>

        {/* Loading skeleton (shown while the AI is generating) */}
        {loading && !itinerary && (
          <div ref={skeletonRef} className="scroll-mt-24">
            <ItinerarySkeleton progress={progress} />
          </div>
        )}

        {/* Results */}
        {itinerary && (
          <div ref={itineraryRef} className="space-y-12 animate-in fade-in slide-in-from-bottom-5 duration-700">
            {/* Summary bar */}
            <div className="bg-white rounded-3xl shadow-xl border border-midnight/5 p-8 flex flex-wrap items-center gap-8 justify-between">
              <div className="flex items-center gap-5">
                <div className="bg-fog p-4 rounded-2xl">
                  <Plane className="text-harbor" size={32} />
                </div>
                <div>
                  <div className="text-xs text-midnight/40 uppercase tracking-widest font-bold mb-1">Destination</div>
                  <div className="font-heading font-bold text-3xl text-midnight">{itinerary.destination}</div>
                </div>
              </div>
              
              <div className="flex items-center gap-8 flex-wrap">
                <div className="flex flex-col">
                  <div className="text-xs text-midnight/40 uppercase tracking-widest font-bold mb-1">Duration</div>
                  <div className="flex items-center gap-2 font-heading font-bold text-xl text-midnight">
                    <Calendar size={18} className="text-harbor/60" />
                    {itinerary.days.length} Days
                  </div>
                </div>
                <div className="flex flex-col">
                  <div className="text-xs text-midnight/40 uppercase tracking-widest font-bold mb-1">Total Est.</div>
                  <div
                    className={`cost-display font-bold text-2xl flex items-center gap-1 ${
                      isOverBudget ? 'text-sunset' : 'text-moss'
                    }`}
                  >
                    <DollarSign size={20} />
                    {calculatedTotalCost?.toLocaleString()}
                  </div>
                </div>
                <button
                  onClick={handleDownloadPDF}
                  className="flex items-center gap-2 bg-midnight text-white px-6 py-4 rounded-2xl font-heading font-bold text-sm hover:bg-harbor transition-all shadow-lg active:scale-95 group"
                >
                  <Download size={18} className="group-hover:translate-y-0.5 transition-transform" />
                  Save PDF
                </button>
              </div>
            </div>

            {/* Hidden Printable View for PDF Generation */}
            <div ref={fullItineraryRef} style={{ display: 'none' }} className="p-12 space-y-12">
              <div className="flex items-center justify-between border-b-2 border-midnight/10 pb-8">
                <div>
                  <h1 className="text-4xl font-heading font-bold text-midnight">{itinerary.destination}</h1>
                  <p className="text-sm text-midnight/50 font-bold uppercase tracking-widest mt-2">{itinerary.days.length} DAY ITINERARY</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-midnight/40 font-bold uppercase tracking-widest">Estimated Total</p>
                  <p className="text-3xl font-heading font-bold text-midnight">${calculatedTotalCost?.toLocaleString()}</p>
                </div>
              </div>
              <div className="space-y-8">
                {itinerary.days.map((day, i) => (
                  <ItineraryCard key={`pdf-${day.day}`} day={day} index={i} places={places} />
                ))}
              </div>
              {itinerary.budgetSavingTips?.length > 0 && (
                <div className="pt-8 border-t-2 border-midnight/10">
                  <h2 className="text-2xl font-heading font-bold text-midnight mb-6 uppercase tracking-widest">Pro Saving Tips</h2>
                  <div className="grid grid-cols-2 gap-6">
                    {itinerary.budgetSavingTips.map((tip, i) => (
                      <p key={i} className="text-sm text-midnight/70 font-medium italic">• {tip}</p>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Map */}
            <div>
                <h2 className="font-heading font-bold text-2xl text-midnight mb-4 flex items-center gap-3">
                  <MapIcon className="text-harbor" size={24} />
                  Visual Route
                  {geocoding && (
                    <span className="text-xs font-body font-bold text-harbor animate-pulse bg-harbor/5 px-3 py-1 rounded-full uppercase tracking-tighter">
                      Pinning Locations…
                    </span>
                  )}
                </h2>
                {/* ROOT-CAUSE FIX: this wrapper used to be `flex items-center justify-center`, which
                    shrank the map to zero width (the "vertical line"). It is now a plain block
                    with an explicit height so the map can fill it. */}
                <div className="relative rounded-3xl overflow-hidden border-4 border-white shadow-xl h-[420px] bg-white">
                  {places.length > 0 && <MapView places={places} />}

                  {/* Nothing pinned yet: animated skeleton while we look up locations */}
                  {places.length === 0 && geocoding && (
                    <div className="absolute inset-0">
                      <MapSkeleton height="100%" label="Preparing your map…" />
                    </div>
                  )}

                  {/* Pins are still arriving: small live counter on top of the map */}
                  {places.length > 0 && geocoding && geoProgress.total > 0 && (
                    <div className="absolute top-3 right-3 z-[500] bg-white/90 backdrop-blur px-3 py-1.5 rounded-full shadow-md text-[10px] font-bold uppercase tracking-widest text-harbor flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-sunset animate-pulse" />
                      Pinning {geoProgress.done}/{geoProgress.total}
                    </div>
                  )}

                  {/* Finished but nothing could be mapped */}
                  {places.length === 0 && !geocoding && (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-midnight/40">
                      <MapIcon size={20} className="text-midnight/20" />
                      <p className="font-body font-bold text-xs uppercase tracking-widest">{geocodeError || 'Map data unavailable'}</p>
                      <button
                        onClick={retryGeocode}
                        className="mt-1 text-[10px] font-bold text-harbor underline underline-offset-2 hover:text-harbor/80"
                      >
                        Retry map lookup
                      </button>
                    </div>
                  )}
                </div>
              </div>

            {/* Day Selection Tab Bar */}
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="font-heading font-bold text-2xl text-midnight flex items-center gap-3">
                  <Calendar className="text-harbor" size={24} />
                  Daily Breakdown
                </h2>
              </div>
              
              <div className="flex items-center gap-2 overflow-x-auto pb-4 scrollbar-hide -mx-4 px-4">
                {itinerary.days.map((day) => (
                  <button
                    key={day.day}
                    onClick={() => setActiveDay(day.day)}
                    className={`shrink-0 px-6 py-3 rounded-2xl font-heading font-bold text-sm transition-all border ${
                      activeDay === day.day
                        ? 'bg-harbor text-white border-harbor shadow-lg shadow-harbor/20 scale-105'
                        : 'bg-white text-midnight/40 border-midnight/5 hover:border-harbor/30 hover:text-midnight/60'
                    }`}
                  >
                    Day {day.day}
                  </button>
                ))}
              </div>

              <div className="animate-in fade-in slide-in-from-right-5 duration-500">
                {itinerary.days.filter(d => d.day === activeDay).map((day, i) => (
                  <ItineraryCard key={day.day} day={day} index={i} places={places} />
                ))}
              </div>
            </div>

            {/* Budget saving tips */}
            {itinerary.budgetSavingTips?.length > 0 && (
              <div className="bg-white rounded-3xl shadow-xl border border-midnight/5 p-8 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-8 opacity-5">
                  <DollarSign size={120} className="text-midnight" />
                </div>
                <h2 className="font-heading font-bold text-2xl text-midnight mb-6 flex items-center gap-3">
                  <Sparkles className="text-compass" size={24} />
                  Pro Student Saving Tips
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {itinerary.budgetSavingTips.map((tip, i) => (
                    <div key={i} className="flex items-start gap-4 p-4 rounded-2xl bg-fog/50 border border-midnight/5">
                      <div className="w-8 h-8 rounded-lg bg-harbor/10 flex items-center justify-center shrink-0 font-bold text-harbor text-xs">
                        {i + 1}
                      </div>
                      <p className="text-sm text-midnight/80 font-medium leading-relaxed">{tip}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="border-t border-midnight/5 py-12 px-4 mt-20 bg-white">
        <div className="max-w-5xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-col items-center md:items-start gap-2">
            <span className="font-heading font-bold text-harbor text-xl tracking-tight">TripWise</span>
            <p className="text-xs text-midnight/40 font-bold uppercase tracking-widest">Empowering Student Travel</p>
          </div>
          
          <div className="flex gap-8 text-xs font-bold text-midnight/30 uppercase tracking-widest">
            <span className="flex items-center gap-2"><Info size={14} /> OpenStreetMap Data</span>
            <span className="flex items-center gap-2"><Backpack size={14} /> Built for Students</span>
          </div>

          <div className="text-[10px] text-midnight/20 font-mono">
            &copy; {new Date().getFullYear()} ALL RIGHTS RESERVED
          </div>
        </div>
      </footer>
    </div>
  );
}
