"use client";
import { useEffect, useState } from 'react';
import { TrendingUp, ShieldCheck, AlertTriangle, Info, CheckCircle2 } from 'lucide-react';

export default function PricingEnginePage() {
  const [tours, setTours] = useState([]);
  const [loading, setLoading] = useState(true);
  const [recommendations, setRecommendations] = useState<any>({});
  const [applying, setApplying] = useState<string | null>(null);

  useEffect(() => {
    fetchTours();
  }, []);

  const fetchTours = async () => {
    try {
      const res = await fetch('/api/tours?limit=10'); // Focus on top 10 for demo
      const data = await res.json();
      setTours(data.tours || []);
      setLoading(false);
      
      // Auto-fetch recommendations for visible tours
      if (data.tours) {
        data.tours.forEach((t: any) => getAIAdvice(t.id));
      }
    } catch (err) {
      console.error("Fetch tours error:", err);
      setLoading(false);
    }
  };

  const getAIAdvice = async (tourId: string) => {
    try {
      const res = await fetch(`/api/pricing/recommend?tourId=${tourId}`);
      const advice = await res.json();
      setRecommendations((prev: any) => ({ ...prev, [tourId]: advice }));
    } catch (err) {
      console.error("Advice error:", err);
    }
  };

  const handleApply = async (tourId: string, tour: any) => {
    const advice = recommendations[tourId];
    if (!advice || !advice.recommendation) return;

    setApplying(tourId);
    const adjustment = advice.recommendation.suggestedAdjustment || 0;
    const newMarkup = tour.baseMarkup + adjustment;

    try {
      const res = await fetch('/api/pricing/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tourId,
          newMarkup,
          reason: advice.recommendation.reasoning || advice.recommendation.reason || 'AI Optimized Markup'
        })
      });

      if (res.ok) {
        alert("Price Updated Successfully!");
        fetchTours(); // Refresh data
      }
    } catch (err) {
      alert("Failed to apply price.");
    } finally {
      setApplying(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header Info */}
      <div className="bg-blue-600 rounded-2xl p-8 text-white flex justify-between items-center shadow-xl shadow-blue-100">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <ShieldCheck size={28} />
            AI Pricing Co-Pilot
          </h2>
          <p className="opacity-80 mt-1">AI generates suggestions based on demand and competitors. Humans approve final changes.</p>
        </div>
        <div className="bg-white/10 px-4 py-2 rounded-lg border border-white/20 text-sm">
          Deterministic Mode: <span className="font-bold">ON</span>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-20 text-gray-500">Calculating market positions...</div>
      ) : (
        <div className="space-y-4">
          {tours.map((tour: any) => {
            const advice = recommendations[tour.id];
            // Fix: Strict check to ensure we are actually processing
            const isProcessing = advice === undefined;
            const adjustment = advice?.recommendation?.suggestedAdjustment || 0;
            
            return (
              <div key={tour.id} className="bg-white border rounded-xl p-6 shadow-sm hover:border-blue-300 transition-all">
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                  
                  {/* Column 1: Tour Info */}
                  <div>
                    <h3 className="font-bold text-gray-900">{tour.name}</h3>
                    <p className="text-xs text-gray-500 mt-1 uppercase tracking-widest">{tour.category}</p>
                    <div className="mt-4">
                      <p className="text-[10px] text-gray-400 font-bold uppercase">Current Price</p>
                      <p className="text-xl font-black text-gray-900">
                        ${(tour.basePrice * (1 + tour.baseMarkup / 100)).toFixed(2)}
                      </p>
                      <p className="text-xs text-gray-400">Base: ${tour.basePrice} (+{tour.baseMarkup}%)</p>
                    </div>
                  </div>

                  {/* Column 2: Signals */}
                  <div className="bg-gray-50 rounded-lg p-4 flex flex-col justify-center space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-gray-500">Competitor Gap</span>
                      <span className={`text-xs font-bold ${advice?.signals?.priceGap?.startsWith('-') ? 'text-green-600' : 'text-red-600'}`}>
                        {advice?.signals?.priceGap || '---'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-gray-500">Demand Score</span>
                      <span className="text-xs font-bold text-gray-900">{advice?.signals?.demandScore ?? '---'}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-gray-500">Scarcity</span>
                      <span className="text-xs font-bold text-gray-900">
                        {advice?.signals?.scarcityScore !== undefined ? `${(advice.signals.scarcityScore * 100).toFixed(0)}%` : '---'}
                      </span>
                    </div>
                  </div>

                  {/* Column 3: AI Recommendation */}
                  <div className={`rounded-lg p-4 border flex flex-col justify-center ${adjustment > 0 ? 'bg-green-50 border-green-100' : adjustment < 0 ? 'bg-orange-50 border-orange-100' : 'bg-gray-50 border-gray-100'}`}>
                    {isProcessing ? (
                      <div className="animate-pulse flex items-center gap-2 text-gray-400 text-sm">
                         Analyzing signals...
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center gap-2 mb-2">
                          {adjustment > 0 ? <TrendingUp className="text-green-600" size={18}/> : <AlertTriangle className="text-orange-600" size={18}/>}
                          <span className="text-sm font-bold text-gray-900">
                            AI Suggests: <span className={adjustment > 0 ? 'text-green-600' : 'text-orange-600'}>
                              {adjustment > 0 ? '+' : ''}{adjustment}%
                            </span>
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-600 leading-relaxed italic">
                          {/* FIX: Safe access with fallback string */}
                          "{advice?.recommendation?.reasoning || advice?.recommendation?.reason || "Stability detected. No adjustment suggested."}"
                        </p>
                      </>
                    )}
                  </div>

                  {/* Column 4: Action */}
                  <div className="flex flex-col justify-center items-end">
                    <button 
                      onClick={() => handleApply(tour.id, tour)}
                      disabled={isProcessing || applying === tour.id || adjustment === 0}
                      className="w-full bg-gray-900 text-white rounded-lg py-3 px-4 text-sm font-bold hover:bg-blue-600 transition-colors disabled:bg-gray-200 disabled:text-gray-400 flex items-center justify-center gap-2"
                    >
                      {applying === tour.id ? "Applying..." : "Approve & Apply"}
                      <CheckCircle2 size={16} />
                    </button>
                    <p className="text-[10px] text-gray-400 mt-2">Target Markup: {(tour.baseMarkup + adjustment).toFixed(1)}%</p>
                  </div>

                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}















// "use client";
// import { useEffect, useState } from 'react';
// import { TrendingUp, ShieldCheck, AlertTriangle, Info, CheckCircle2 } from 'lucide-react';

// export default function PricingEnginePage() {
//   const [tours, setTours] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [recommendations, setRecommendations] = useState<any>({});
//   const [applying, setApplying] = useState<string | null>(null);

//   useEffect(() => {
//     fetchTours();
//   }, []);

//   const fetchTours = async () => {
//     const res = await fetch('/api/tours?limit=10'); // Focus on top 10 for demo
//     const data = await res.json();
//     setTours(data.tours);
//     setLoading(false);
    
//     // Auto-fetch recommendations for visible tours
//     data.tours.forEach((t: any) => getAIAdvice(t.id));
//   };

//   const getAIAdvice = async (tourId: string) => {
//     try {
//       const res = await fetch(`/api/pricing/recommend?tourId=${tourId}`);
//       const advice = await res.json();
//       setRecommendations((prev: any) => ({ ...prev, [tourId]: advice }));
//     } catch (err) {
//       console.error("Advice error:", err);
//     }
//   };

//   const handleApply = async (tourId: string, tour: any) => {
//     const advice = recommendations[tourId];
//     if (!advice) return;

//     setApplying(tourId);
//     const newMarkup = tour.baseMarkup + advice.recommendation.suggestedAdjustment;

//     try {
//       const res = await fetch('/api/pricing/apply', {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({
//           tourId,
//           newMarkup,
//           reason: advice.recommendation.reasoning
//         })
//       });

//       if (res.ok) {
//         alert("Price Updated Successfully!");
//         fetchTours(); // Refresh data
//       }
//     } catch (err) {
//       alert("Failed to apply price.");
//     } finally {
//       setApplying(null);
//     }
//   };

//   return (
//     <div className="space-y-8">
//       {/* Header Info */}
//       <div className="bg-blue-600 rounded-2xl p-8 text-white flex justify-between items-center shadow-xl shadow-blue-100">
//         <div>
//           <h2 className="text-2xl font-bold flex items-center gap-2">
//             <ShieldCheck size={28} />
//             AI Pricing Co-Pilot
//           </h2>
//           <p className="opacity-80 mt-1">AI generates suggestions based on demand and competitors. Humans approve final changes.</p>
//         </div>
//         <div className="bg-white/10 px-4 py-2 rounded-lg border border-white/20 text-sm">
//           Deterministic Mode: <span className="font-bold">ON</span>
//         </div>
//       </div>

//       {loading ? (
//         <div className="text-center py-20 text-gray-500">Calculating market positions...</div>
//       ) : (
//         <div className="space-y-4">
//           {tours.map((tour: any) => {
//             const advice = recommendations[tour.id];
//             const isProcessing = advice === undefined;
//             const adjustment = advice?.recommendation?.suggestedAdjustment || 0;
            
//             return (
//               <div key={tour.id} className="bg-white border rounded-xl p-6 shadow-sm hover:border-blue-300 transition-all">
//                 <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                  
//                   {/* Column 1: Tour Info */}
//                   <div>
//                     <h3 className="font-bold text-gray-900">{tour.name}</h3>
//                     <p className="text-xs text-gray-500 mt-1 uppercase tracking-widest">{tour.category}</p>
//                     <div className="mt-4">
//                       <p className="text-[10px] text-gray-400 font-bold uppercase">Current Price</p>
//                       <p className="text-xl font-black text-gray-900">
//                         ${(tour.basePrice * (1 + tour.baseMarkup / 100)).toFixed(2)}
//                       </p>
//                       <p className="text-xs text-gray-400">Base: ${tour.basePrice} (+{tour.baseMarkup}%)</p>
//                     </div>
//                   </div>

//                   {/* Column 2: Signals */}
//                   <div className="bg-gray-50 rounded-lg p-4 flex flex-col justify-center space-y-3">
//                     <div className="flex justify-between items-center">
//                       <span className="text-xs text-gray-500">Competitor Gap</span>
//                       <span className={`text-xs font-bold ${advice?.signals?.priceGap.startsWith('-') ? 'text-green-600' : 'text-red-600'}`}>
//                         {advice?.signals?.priceGap || '---'}
//                       </span>
//                     </div>
//                     <div className="flex justify-between items-center">
//                       <span className="text-xs text-gray-500">Demand Score</span>
//                       <span className="text-xs font-bold text-gray-900">{advice?.signals?.demandScore || '---'}</span>
//                     </div>
//                     <div className="flex justify-between items-center">
//                       <span className="text-xs text-gray-500">Scarcity</span>
//                       <span className="text-xs font-bold text-gray-900">{(advice?.signals?.scarcityScore * 100).toFixed(0)}%</span>
//                     </div>
//                   </div>

//                   {/* Column 3: AI Recommendation */}
//                   <div className={`rounded-lg p-4 border flex flex-col justify-center ${adjustment > 0 ? 'bg-green-50 border-green-100' : adjustment < 0 ? 'bg-orange-50 border-orange-100' : 'bg-gray-50 border-gray-100'}`}>
//                     {isProcessing ? (
//                       <div className="animate-pulse flex items-center gap-2 text-gray-400 text-sm">
//                          Analyzing signals...
//                       </div>
//                     ) : (
//                       <>
//                         <div className="flex items-center gap-2 mb-2">
//                           {adjustment > 0 ? <TrendingUp className="text-green-600" size={18}/> : <AlertTriangle className="text-orange-600" size={18}/>}
//                           <span className="text-sm font-bold text-gray-900">
//                             AI Suggests: <span className={adjustment > 0 ? 'text-green-600' : 'text-orange-600'}>
//                               {adjustment > 0 ? '+' : ''}{adjustment}%
//                             </span>
//                           </span>
//                         </div>
//                         <p className="text-[11px] text-gray-600 leading-relaxed italic">
//                           "{advice.recommendation.reasoning}"
//                         </p>
//                       </>
//                     )}
//                   </div>

//                   {/* Column 4: Action */}
//                   <div className="flex flex-col justify-center items-end">
//                     <button 
//                       onClick={() => handleApply(tour.id, tour)}
//                       disabled={isProcessing || applying === tour.id || adjustment === 0}
//                       className="w-full bg-gray-900 text-white rounded-lg py-3 px-4 text-sm font-bold hover:bg-blue-600 transition-colors disabled:bg-gray-200 disabled:text-gray-400 flex items-center justify-center gap-2"
//                     >
//                       {applying === tour.id ? "Applying..." : "Approve & Apply"}
//                       <CheckCircle2 size={16} />
//                     </button>
//                     <p className="text-[10px] text-gray-400 mt-2">Final Markup: {(tour.baseMarkup + adjustment).toFixed(1)}%</p>
//                   </div>

//                 </div>
//               </div>
//             );
//           })}
//         </div>
//       )}
//     </div>
//   );
// }