"use client";
import { useEffect, useState, useCallback } from 'react';
import { Search, Filter, ChevronLeft, ChevronRight, AlertCircle, Loader2, Zap } from 'lucide-react';
import { trackEvent } from '../../../lib/analytics/tracker';

export default function ToursPage() {
  // --- STATES ---
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');

  // State for Competitor Results (Market Scans)
  const [scanResults, setScanResults] = useState<any>({});

  // --- LOGIC: FETCH TOURS ---
  const fetchTours = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const res = await fetch(`/api/tours?page=${page}&search=${search}`);
      
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.details || 'Failed to fetch tours');
      }

      const json = await res.json();
      setData(json);
    } catch (err: any) {
      console.error("Frontend Error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  // --- LOGIC: SCAN COMPETITORS ---
  const scanCompetitors = async (tourId: string) => {
    setScanResults((prev: any) => ({ ...prev, [tourId]: 'loading' }));
    try {
      const res = await fetch('/api/admin/scrape-competitors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tourId })
      });
      
      if (!res.ok) throw new Error('Scan failed');
      
      const data = await res.json();
      setScanResults((prev: any) => ({ ...prev, [tourId]: data }));
    } catch (err) {
      console.error("Scan Error:", err);
      setScanResults((prev: any) => ({ ...prev, [tourId]: 'error' }));
    }
  };

  /**
   * UPDATED: Traffic Simulation Logic
   * Uses sequential execution with a 50ms delay between events
   * to satisfy browser concurrent connection limits and Middleware checks.
   */
  const simulateTraffic = async (tourId: string) => {
    console.log(`[Simulate] Throttling traffic spike for ${tourId}...`);
    
    // Define a sequence of events to simulate realistic user behavior
    const eventSequence = [
      { type: 'view_tour' as const, meta: {} },
      { type: 'view_tour' as const, meta: {} },
      { type: 'search' as const, meta: { query: 'auto-sim' } },
      { type: 'compare_tour' as const, meta: {} },
      { type: 'view_tour' as const, meta: {} },
      { type: 'add_to_cart' as const, meta: {} },
      { type: 'view_tour' as const, meta: {} },
    ];

    try {
      // Sequential execution to prevent "Failed to fetch" connection flooding
      for (const event of eventSequence) {
        // We await each call so the browser finishes the request before starting the next
        await trackEvent(event.type, tourId, event.meta);
        
        // Wait 50ms before the next event to allow network processing
        await new Promise(resolve => setTimeout(resolve, 50));
      }
      
      alert("Traffic Simulated Successfully! Connection throttling applied to prevent network errors. Analytics should now register a demand spike.");
    } catch (err) {
      console.error("Simulation sequence failed:", err);
      alert("Simulation partially failed. Ensure you are logged in and check the console.");
    }
  };

  // --- EFFECT: SEARCH DEBOUNCE ---
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchTours();
      
      if (search.trim()) {
        trackEvent('search', undefined, { query: search });
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [fetchTours, search]);

  return (
    <div className="space-y-6">
      {/* Filters Bar */}
      <div className="flex flex-wrap gap-4 items-center justify-between bg-white p-4 rounded-xl border shadow-sm">
        <div className="relative flex-1 max-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Search tours by name..."
            className="w-full pl-10 pr-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 transition text-gray-900"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1); 
            }}
          />
        </div>
        <div className="flex gap-2">
          <button className="flex items-center gap-2 px-4 py-2 border rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 transition">
            <Filter size={16} />
            Categories
          </button>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-100 rounded-xl text-red-600">
          <AlertCircle size={20} />
          <p className="text-sm font-medium">Error: {error}</p>
          <button 
            onClick={() => fetchTours()} 
            className="ml-auto underline text-xs font-bold"
          >
            Retry
          </button>
        </div>
      )}

      {/* Tours Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-64 bg-gray-100 animate-pulse rounded-xl border"></div>
          ))}
        </div>
      ) : data?.tours?.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 bg-white rounded-xl border border-dashed">
          <p className="text-gray-500 font-medium">No tours found matching your criteria.</p>
          <button 
            onClick={() => { setSearch(''); setPage(1); }}
            className="mt-2 text-blue-600 text-sm font-bold hover:underline"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {data?.tours.map((tour: any) => (
              <div key={tour.id} className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow overflow-hidden group flex flex-col">
                <div className="p-5 flex-1">
                  <div className="flex justify-between items-start mb-4">
                    <span className="px-2 py-1 bg-blue-50 text-blue-600 text-[10px] font-bold uppercase rounded tracking-wider">
                      {tour.category || 'General'}
                    </span>
                    <span className="text-xs text-gray-400">ID: {tour.id.slice(-6)}</span>
                  </div>
                  <h3 className="font-bold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors">
                    {tour.name}
                  </h3>
                  <div className="flex justify-between items-end mt-6">
                    <div>
                      <p className="text-[10px] text-gray-500 uppercase font-semibold">Base Price</p>
                      <p className="text-2xl font-black text-gray-900">${tour.basePrice}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-gray-500 uppercase font-semibold">Base Markup</p>
                      <p className="text-lg font-bold text-green-600">+{tour.baseMarkup}%</p>
                    </div>
                  </div>
                </div>

                {/* Interactive Section */}
                <div className="px-5 py-3 bg-gray-50 border-t space-y-3">
                  <div className="flex justify-between items-center">
                    <div className="flex flex-col">
                      <span className="text-[10px] text-gray-500 font-medium">
                        {tour.availableSeats ?? 0} seats left
                      </span>
                      <button 
                        className="text-[10px] font-bold text-blue-600 hover:underline text-left mt-0.5"
                        onClick={() => trackEvent('view_tour', tour.id)}
                      >
                        View Details
                      </button>
                    </div>
                    
                    <div className="flex gap-2">
                      <button 
                        onClick={() => simulateTraffic(tour.id)}
                        className="flex items-center gap-1 text-[10px] font-bold border border-gray-300 text-gray-600 px-2 py-1.5 rounded hover:bg-gray-100 transition"
                        title="Simulate sequential traffic spike"
                      >
                        <Zap size={10} className="text-yellow-500 fill-yellow-500" />
                        Simulate
                      </button>

                      <button 
                        onClick={() => scanCompetitors(tour.id)}
                        disabled={scanResults[tour.id] === 'loading'}
                        className="flex items-center gap-1.5 text-[10px] font-bold bg-gray-900 text-white px-3 py-1.5 rounded hover:bg-gray-800 transition disabled:bg-gray-500"
                      >
                        {scanResults[tour.id] === 'loading' && <Loader2 size={10} className="animate-spin" />}
                        {scanResults[tour.id] === 'loading' ? 'Scanning...' : 'Scan Market'}
                      </button>
                    </div>
                  </div>
                  
                  {/* Price Gap Visualization */}
                  {scanResults[tour.id] && scanResults[tour.id] !== 'loading' && scanResults[tour.id] !== 'error' && (
                    <div className="pt-2 border-t border-gray-200 animate-in fade-in slide-in-from-top-1 duration-300">
                      <div className="flex justify-between items-center">
                        <p className="text-[10px] font-bold text-gray-400 uppercase">Market Gap</p>
                        <p className={`text-xs font-black ${scanResults[tour.id].priceGap > 0 ? 'text-red-500' : 'text-green-500'}`}>
                          {scanResults[tour.id].priceGap > 0 ? 'OVERPRICED' : 'COMPETITIVE'} ({scanResults[tour.id].priceGap > 0 ? '+' : ''}{(scanResults[tour.id].priceGap * 100).toFixed(1)}%)
                        </p>
                      </div>
                    </div>
                  )}

                  {scanResults[tour.id] === 'error' && (
                    <p className="text-[10px] text-red-500 font-medium italic">Market scan failed.</p>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between mt-8 pb-8">
            <p className="text-sm text-gray-500">
              Showing {((page - 1) * 12) + 1} to {Math.min(page * 12, data?.pagination.total)} of {data?.pagination.total} tours
            </p>
            <div className="flex gap-2">
              <button
                disabled={page === 1}
                onClick={() => setPage(p => p - 1)}
                className="p-2 border rounded-lg hover:bg-gray-50 disabled:opacity-50 transition"
              >
                <ChevronLeft size={20} />
              </button>
              <button
                disabled={page >= data?.pagination.pages}
                onClick={() => setPage(p => p + 1)}
                className="p-2 border rounded-lg hover:bg-gray-50 disabled:opacity-50 transition"
              >
                <ChevronRight size={20} />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}







// "use client";
// import { useEffect, useState, useCallback } from 'react';
// import { Search, Filter, ChevronLeft, ChevronRight, AlertCircle, Loader2, Zap } from 'lucide-react';
// import { trackEvent } from '../../../lib/analytics/tracker';

// export default function ToursPage() {
//   // --- STATES ---
//   const [data, setData] = useState<any>(null);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState<string | null>(null);
//   const [page, setPage] = useState(1);
//   const [search, setSearch] = useState('');

//   // State for Competitor Results (Market Scans)
//   const [scanResults, setScanResults] = useState<any>({});

//   // --- LOGIC: FETCH TOURS ---
//   const fetchTours = useCallback(async () => {
//     try {
//       setLoading(true);
//       setError(null);
      
//       const res = await fetch(`/api/tours?page=${page}&search=${search}`);
      
//       if (!res.ok) {
//         const errorData = await res.json();
//         throw new Error(errorData.details || 'Failed to fetch tours');
//       }

//       const json = await res.json();
//       setData(json);
//     } catch (err: any) {
//       console.error("Frontend Error:", err);
//       setError(err.message);
//     } finally {
//       setLoading(false);
//     }
//   }, [page, search]);

//   // --- LOGIC: SCAN COMPETITORS ---
//   const scanCompetitors = async (tourId: string) => {
//     setScanResults((prev: any) => ({ ...prev, [tourId]: 'loading' }));
//     try {
//       const res = await fetch('/api/admin/scrape-competitors', {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ tourId })
//       });
      
//       if (!res.ok) throw new Error('Scan failed');
      
//       const data = await res.json();
//       setScanResults((prev: any) => ({ ...prev, [tourId]: data }));
//     } catch (err) {
//       console.error("Scan Error:", err);
//       setScanResults((prev: any) => ({ ...prev, [tourId]: 'error' }));
//     }
//   };

//   /**
//    * UPDATED: Traffic Simulation Logic
//    * Uses sequential processing (for...of) with a 100ms delay 
//    * to prevent browser fetch congestion and Middleware 401/Network errors.
//    */
//   const simulateTraffic = async (tourId: string) => {
//     console.log(`[Simulate] Starting traffic spike for ${tourId}...`);
    
//     // Define a sequence of events to simulate realistic user behavior
//     const eventSequence = [
//       { type: 'view_tour' as const },
//       { type: 'view_tour' as const },
//       { type: 'search' as const, meta: { query: 'auto-sim' } },
//       { type: 'compare_tour' as const },
//       { type: 'view_tour' as const },
//       { type: 'add_to_cart' as const },
//       { type: 'view_tour' as const },
//     ];

//     try {
//       for (const item of eventSequence) {
//         // Execute tracking sequentially
//         await trackEvent(item.type, tourId, item.meta);
        
//         // Wait 100ms between each event to give the Middleware and DB time to breathe
//         await new Promise(resolve => setTimeout(resolve, 100));
//       }
      
//       alert("Traffic Simulated! The analytics engine will now register high demand for this tour. Check the Analytics Dashboard to see the results.");
//     } catch (err) {
//       console.error("Simulation failed:", err);
//       alert("Simulation partially failed. Check console for details.");
//     }
//   };

//   // --- EFFECT: SEARCH DEBOUNCE ---
//   useEffect(() => {
//     const delayDebounceFn = setTimeout(() => {
//       fetchTours();
      
//       if (search.trim()) {
//         trackEvent('search', undefined, { query: search });
//       }
//     }, 300);

//     return () => clearTimeout(delayDebounceFn);
//   }, [fetchTours, search]);

//   return (
//     <div className="space-y-6">
//       {/* Filters Bar */}
//       <div className="flex flex-wrap gap-4 items-center justify-between bg-white p-4 rounded-xl border shadow-sm">
//         <div className="relative flex-1 max-w-md">
//           <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
//           <input
//             type="text"
//             placeholder="Search tours by name..."
//             className="w-full pl-10 pr-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 transition text-gray-900"
//             value={search}
//             onChange={(e) => {
//               setSearch(e.target.value);
//               setPage(1); 
//             }}
//           />
//         </div>
//         <div className="flex gap-2">
//           <button className="flex items-center gap-2 px-4 py-2 border rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 transition">
//             <Filter size={16} />
//             Categories
//           </button>
//         </div>
//       </div>

//       {/* Error State */}
//       {error && (
//         <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-100 rounded-xl text-red-600">
//           <AlertCircle size={20} />
//           <p className="text-sm font-medium">Error: {error}</p>
//           <button 
//             onClick={() => fetchTours()} 
//             className="ml-auto underline text-xs font-bold"
//           >
//             Retry
//           </button>
//         </div>
//       )}

//       {/* Tours Grid */}
//       {loading ? (
//         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
//           {[...Array(6)].map((_, i) => (
//             <div key={i} className="h-64 bg-gray-100 animate-pulse rounded-xl border"></div>
//           ))}
//         </div>
//       ) : data?.tours?.length === 0 ? (
//         <div className="flex flex-col items-center justify-center py-20 bg-white rounded-xl border border-dashed">
//           <p className="text-gray-500 font-medium">No tours found matching your criteria.</p>
//           <button 
//             onClick={() => { setSearch(''); setPage(1); }}
//             className="mt-2 text-blue-600 text-sm font-bold hover:underline"
//           >
//             Clear filters
//           </button>
//         </div>
//       ) : (
//         <>
//           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
//             {data?.tours.map((tour: any) => (
//               <div key={tour.id} className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow overflow-hidden group flex flex-col">
//                 <div className="p-5 flex-1">
//                   <div className="flex justify-between items-start mb-4">
//                     <span className="px-2 py-1 bg-blue-50 text-blue-600 text-[10px] font-bold uppercase rounded tracking-wider">
//                       {tour.category || 'General'}
//                     </span>
//                     <span className="text-xs text-gray-400">ID: {tour.id.slice(-6)}</span>
//                   </div>
//                   <h3 className="font-bold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors">
//                     {tour.name}
//                   </h3>
//                   <div className="flex justify-between items-end mt-6">
//                     <div>
//                       <p className="text-[10px] text-gray-500 uppercase font-semibold">Base Price</p>
//                       <p className="text-2xl font-black text-gray-900">${tour.basePrice}</p>
//                     </div>
//                     <div className="text-right">
//                       <p className="text-[10px] text-gray-500 uppercase font-semibold">Base Markup</p>
//                       <p className="text-lg font-bold text-green-600">+{tour.baseMarkup}%</p>
//                     </div>
//                   </div>
//                 </div>

//                 {/* Interactive Section (Scan + Analytics + Simulation) */}
//                 <div className="px-5 py-3 bg-gray-50 border-t space-y-3">
//                   <div className="flex justify-between items-center">
//                     <div className="flex flex-col">
//                       <span className="text-[10px] text-gray-500 font-medium">
//                         {tour.availableSeats ?? 0} seats left
//                       </span>
//                       <button 
//                         className="text-[10px] font-bold text-blue-600 hover:underline text-left mt-0.5"
//                         onClick={() => trackEvent('view_tour', tour.id)}
//                       >
//                         View Details
//                       </button>
//                     </div>
                    
//                     <div className="flex gap-2">
//                       <button 
//                         onClick={() => simulateTraffic(tour.id)}
//                         className="flex items-center gap-1 text-[10px] font-bold border border-gray-300 text-gray-600 px-2 py-1.5 rounded hover:bg-gray-100 transition"
//                         title="Simulate traffic spike (Views, Searches, Comparisons)"
//                       >
//                         <Zap size={10} className="text-yellow-500 fill-yellow-500" />
//                         Simulate
//                       </button>

//                       <button 
//                         onClick={() => scanCompetitors(tour.id)}
//                         disabled={scanResults[tour.id] === 'loading'}
//                         className="flex items-center gap-1.5 text-[10px] font-bold bg-gray-900 text-white px-3 py-1.5 rounded hover:bg-gray-800 transition disabled:bg-gray-500"
//                       >
//                         {scanResults[tour.id] === 'loading' && <Loader2 size={10} className="animate-spin" />}
//                         {scanResults[tour.id] === 'loading' ? 'Scanning...' : 'Scan Market'}
//                       </button>
//                     </div>
//                   </div>
                  
//                   {/* Price Gap Visualization */}
//                   {scanResults[tour.id] && scanResults[tour.id] !== 'loading' && scanResults[tour.id] !== 'error' && (
//                     <div className="pt-2 border-t border-gray-200 animate-in fade-in slide-in-from-top-1 duration-300">
//                       <div className="flex justify-between items-center">
//                         <p className="text-[10px] font-bold text-gray-400 uppercase">Market Gap</p>
//                         <p className={`text-xs font-black ${scanResults[tour.id].priceGap > 0 ? 'text-red-500' : 'text-green-500'}`}>
//                           {scanResults[tour.id].priceGap > 0 ? 'OVERPRICED' : 'COMPETITIVE'} ({scanResults[tour.id].priceGap > 0 ? '+' : ''}{(scanResults[tour.id].priceGap * 100).toFixed(1)}%)
//                         </p>
//                       </div>
//                     </div>
//                   )}

//                   {scanResults[tour.id] === 'error' && (
//                     <p className="text-[10px] text-red-500 font-medium italic">Market scan failed.</p>
//                   )}
//                 </div>
//               </div>
//             ))}
//           </div>

//           {/* Pagination */}
//           <div className="flex items-center justify-between mt-8 pb-8">
//             <p className="text-sm text-gray-500">
//               Showing {((page - 1) * 12) + 1} to {Math.min(page * 12, data?.pagination.total)} of {data?.pagination.total} tours
//             </p>
//             <div className="flex gap-2">
//               <button
//                 disabled={page === 1}
//                 onClick={() => setPage(p => p - 1)}
//                 className="p-2 border rounded-lg hover:bg-gray-50 disabled:opacity-50 transition"
//               >
//                 <ChevronLeft size={20} />
//               </button>
//               <button
//                 disabled={page >= data?.pagination.pages}
//                 onClick={() => setPage(p => p + 1)}
//                 className="p-2 border rounded-lg hover:bg-gray-50 disabled:opacity-50 transition"
//               >
//                 <ChevronRight size={20} />
//               </button>
//             </div>
//           </div>
//         </>
//       )}
//     </div>
//   );
// }












// "use client";
// import { useEffect, useState, useCallback } from 'react';
// import { Search, Filter, ChevronLeft, ChevronRight, AlertCircle, Loader2, Zap } from 'lucide-react';
// import { trackEvent } from '../../../lib/analytics/tracker';

// export default function ToursPage() {
//   // Existing States
//   const [data, setData] = useState<any>(null);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState<string | null>(null);
//   const [page, setPage] = useState(1);
//   const [search, setSearch] = useState('');

//   // New State for Competitor Results
//   const [scanResults, setScanResults] = useState<any>({});

//   // Existing Fetch Tours Logic
//   const fetchTours = useCallback(async () => {
//     try {
//       setLoading(true);
//       setError(null);
      
//       const res = await fetch(`/api/tours?page=${page}&search=${search}`);
      
//       if (!res.ok) {
//         const errorData = await res.json();
//         throw new Error(errorData.details || 'Failed to fetch tours');
//       }

//       const json = await res.json();
//       setData(json);
//     } catch (err: any) {
//       console.error("Frontend Error:", err);
//       setError(err.message);
//     } finally {
//       setLoading(false);
//     }
//   }, [page, search]);

//   // New Scan Competitors Logic
//   const scanCompetitors = async (tourId: string) => {
//     setScanResults((prev: any) => ({ ...prev, [tourId]: 'loading' }));
//     try {
//       const res = await fetch('/api/admin/scrape-competitors', {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ tourId })
//       });
      
//       if (!res.ok) throw new Error('Scan failed');
      
//       const data = await res.json();
//       setScanResults((prev: any) => ({ ...prev, [tourId]: data }));
//     } catch (err) {
//       console.error("Scan Error:", err);
//       setScanResults((prev: any) => ({ ...prev, [tourId]: 'error' }));
//     }
//   };

//   /**
//    * UPDATED: Traffic Simulation Logic
//    * Uses sequential processing with a 50ms delay to prevent 
//    * browser fetch congestion and Middleware overload.
//    */
//   const simulateTraffic = async (tourId: string) => {
//     try {
//       const eventSequence = [
//         { type: 'view_tour' as const },
//         { type: 'view_tour' as const },
//         { type: 'search' as const, meta: { query: 'auto-sim' } },
//         { type: 'view_tour' as const },
//         { type: 'view_tour' as const },
//         { type: 'search' as const, meta: { query: 'trend-check' } },
//         { type: 'view_tour' as const },
//       ];

//       for (const item of eventSequence) {
//         await trackEvent(item.type, tourId, item.meta);
//         // Small 50ms delay to prevent browser fetch congestion
//         await new Promise(resolve => setTimeout(resolve, 50));
//       }
      
//       alert("Traffic Simulated! The analytics engine will now register high demand for this tour.");
//     } catch (err) {
//       console.error("Simulation failed:", err);
//     }
//   };

//   // Existing Search Debounce & Event Tracking
//   useEffect(() => {
//     const delayDebounceFn = setTimeout(() => {
//       fetchTours();
      
//       if (search.trim()) {
//         trackEvent('search', undefined, { query: search });
//       }
//     }, 300);

//     return () => clearTimeout(delayDebounceFn);
//   }, [fetchTours, search]);

//   return (
//     <div className="space-y-6">
//       {/* Filters Bar */}
//       <div className="flex flex-wrap gap-4 items-center justify-between bg-white p-4 rounded-xl border shadow-sm">
//         <div className="relative flex-1 max-w-md">
//           <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
//           <input
//             type="text"
//             placeholder="Search tours by name..."
//             className="w-full pl-10 pr-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 transition text-gray-900"
//             value={search}
//             onChange={(e) => {
//               setSearch(e.target.value);
//               setPage(1); 
//             }}
//           />
//         </div>
//         <div className="flex gap-2">
//           <button className="flex items-center gap-2 px-4 py-2 border rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 transition">
//             <Filter size={16} />
//             Categories
//           </button>
//         </div>
//       </div>

//       {/* Error State */}
//       {error && (
//         <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-100 rounded-xl text-red-600">
//           <AlertCircle size={20} />
//           <p className="text-sm font-medium">Error: {error}</p>
//           <button 
//             onClick={() => fetchTours()} 
//             className="ml-auto underline text-xs font-bold"
//           >
//             Retry
//           </button>
//         </div>
//       )}

//       {/* Tours Grid */}
//       {loading ? (
//         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
//           {[...Array(6)].map((_, i) => (
//             <div key={i} className="h-64 bg-gray-100 animate-pulse rounded-xl border"></div>
//           ))}
//         </div>
//       ) : data?.tours?.length === 0 ? (
//         <div className="flex flex-col items-center justify-center py-20 bg-white rounded-xl border border-dashed">
//           <p className="text-gray-500 font-medium">No tours found matching your criteria.</p>
//           <button 
//             onClick={() => { setSearch(''); setPage(1); }}
//             className="mt-2 text-blue-600 text-sm font-bold hover:underline"
//           >
//             Clear filters
//           </button>
//         </div>
//       ) : (
//         <>
//           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
//             {data?.tours.map((tour: any) => (
//               <div key={tour.id} className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow overflow-hidden group flex flex-col">
//                 <div className="p-5 flex-1">
//                   <div className="flex justify-between items-start mb-4">
//                     <span className="px-2 py-1 bg-blue-50 text-blue-600 text-[10px] font-bold uppercase rounded tracking-wider">
//                       {tour.category || 'General'}
//                     </span>
//                     <span className="text-xs text-gray-400">ID: {tour.id.slice(-6)}</span>
//                   </div>
//                   <h3 className="font-bold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors">
//                     {tour.name}
//                   </h3>
//                   <div className="flex justify-between items-end mt-6">
//                     <div>
//                       <p className="text-[10px] text-gray-500 uppercase font-semibold">Base Price</p>
//                       <p className="text-2xl font-black text-gray-900">${tour.basePrice}</p>
//                     </div>
//                     <div className="text-right">
//                       <p className="text-[10px] text-gray-500 uppercase font-semibold">Base Markup</p>
//                       <p className="text-lg font-bold text-green-600">+{tour.baseMarkup}%</p>
//                     </div>
//                   </div>
//                 </div>

//                 {/* Interactive Section (Scan + Analytics + Simulation) */}
//                 <div className="px-5 py-3 bg-gray-50 border-t space-y-3">
//                   <div className="flex justify-between items-center">
//                     <div className="flex flex-col">
//                       <span className="text-[10px] text-gray-500 font-medium">
//                         {tour.availableSeats ?? 0} seats left
//                       </span>
//                       <button 
//                         className="text-[10px] font-bold text-blue-600 hover:underline text-left mt-0.5"
//                         onClick={() => trackEvent('view_tour', tour.id)}
//                       >
//                         View Details
//                       </button>
//                     </div>
                    
//                     <div className="flex gap-2">
//                       <button 
//                         onClick={() => simulateTraffic(tour.id)}
//                         className="flex items-center gap-1 text-[10px] font-bold border border-gray-300 text-gray-600 px-2 py-1.5 rounded hover:bg-gray-100 transition"
//                         title="Simulate 5 views and 2 searches"
//                       >
//                         <Zap size={10} className="text-yellow-500 fill-yellow-500" />
//                         Simulate
//                       </button>

//                       <button 
//                         onClick={() => scanCompetitors(tour.id)}
//                         disabled={scanResults[tour.id] === 'loading'}
//                         className="flex items-center gap-1.5 text-[10px] font-bold bg-gray-900 text-white px-3 py-1.5 rounded hover:bg-gray-800 transition disabled:bg-gray-500"
//                       >
//                         {scanResults[tour.id] === 'loading' && <Loader2 size={10} className="animate-spin" />}
//                         {scanResults[tour.id] === 'loading' ? 'Scanning...' : 'Scan Market'}
//                       </button>
//                     </div>
//                   </div>
                  
//                   {/* Price Gap Visualization */}
//                   {scanResults[tour.id] && scanResults[tour.id] !== 'loading' && scanResults[tour.id] !== 'error' && (
//                     <div className="pt-2 border-t border-gray-200 animate-in fade-in slide-in-from-top-1 duration-300">
//                       <div className="flex justify-between items-center">
//                         <p className="text-[10px] font-bold text-gray-400 uppercase">Market Gap</p>
//                         <p className={`text-xs font-black ${scanResults[tour.id].priceGap > 0 ? 'text-red-500' : 'text-green-500'}`}>
//                           {scanResults[tour.id].priceGap > 0 ? 'OVERPRICED' : 'COMPETITIVE'} ({scanResults[tour.id].priceGap > 0 ? '+' : ''}{(scanResults[tour.id].priceGap * 100).toFixed(1)}%)
//                         </p>
//                       </div>
//                     </div>
//                   )}

//                   {scanResults[tour.id] === 'error' && (
//                     <p className="text-[10px] text-red-500 font-medium italic">Market scan failed.</p>
//                   )}
//                 </div>
//               </div>
//             ))}
//           </div>

//           {/* Pagination */}
//           <div className="flex items-center justify-between mt-8 pb-8">
//             <p className="text-sm text-gray-500">
//               Showing {((page - 1) * 12) + 1} to {Math.min(page * 12, data?.pagination.total)} of {data?.pagination.total} tours
//             </p>
//             <div className="flex gap-2">
//               <button
//                 disabled={page === 1}
//                 onClick={() => setPage(p => p - 1)}
//                 className="p-2 border rounded-lg hover:bg-gray-50 disabled:opacity-50 transition"
//               >
//                 <ChevronLeft size={20} />
//               </button>
//               <button
//                 disabled={page >= data?.pagination.pages}
//                 onClick={() => setPage(p => p + 1)}
//                 className="p-2 border rounded-lg hover:bg-gray-50 disabled:opacity-50 transition"
//               >
//                 <ChevronRight size={20} />
//               </button>
//             </div>
//           </div>
//         </>
//       )}
//     </div>
//   );
// }











// // src/app/dashboard/tours/page.tsx
// "use client";
// import { useEffect, useState, useCallback } from 'react';
// import { Search, Filter, ChevronLeft, ChevronRight, AlertCircle, Loader2, Zap } from 'lucide-react';
// import { trackEvent } from '../../../lib/analytics/tracker';

// export default function ToursPage() {
//   // Existing States
//   const [data, setData] = useState<any>(null);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState<string | null>(null);
//   const [page, setPage] = useState(1);
//   const [search, setSearch] = useState('');

//   // New State for Competitor Results
//   const [scanResults, setScanResults] = useState<any>({});

//   // Existing Fetch Tours Logic
//   const fetchTours = useCallback(async () => {
//     try {
//       setLoading(true);
//       setError(null);
      
//       const res = await fetch(`/api/tours?page=${page}&search=${search}`);
      
//       if (!res.ok) {
//         const errorData = await res.json();
//         throw new Error(errorData.details || 'Failed to fetch tours');
//       }

//       const json = await res.json();
//       setData(json);
//     } catch (err: any) {
//       console.error("Frontend Error:", err);
//       setError(err.message);
//     } finally {
//       setLoading(false);
//     }
//   }, [page, search]);

//   // New Scan Competitors Logic
//   const scanCompetitors = async (tourId: string) => {
//     setScanResults((prev: any) => ({ ...prev, [tourId]: 'loading' }));
//     try {
//       const res = await fetch('/api/admin/scrape-competitors', {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ tourId })
//       });
      
//       if (!res.ok) throw new Error('Scan failed');
      
//       const data = await res.json();
//       setScanResults((prev: any) => ({ ...prev, [tourId]: data }));
//     } catch (err) {
//       console.error("Scan Error:", err);
//       setScanResults((prev: any) => ({ ...prev, [tourId]: 'error' }));
//     }
//   };

//   // NEW: Traffic Simulation Logic
//   const simulateTraffic = async (tourId: string) => {
//     try {
//       // Fire off multiple events to spike the Demand Score
//       const events = [
//         trackEvent('view_tour', tourId),
//         trackEvent('view_tour', tourId),
//         trackEvent('search', tourId, { query: 'auto-sim' }),
//         trackEvent('view_tour', tourId),
//         trackEvent('view_tour', tourId),
//         trackEvent('search', tourId, { query: 'trend-check' }),
//         trackEvent('view_tour', tourId),
//       ];
      
//       await Promise.all(events);
//       alert("Traffic Simulated! The analytics engine will now register high demand for this tour.");
//     } catch (err) {
//       console.error("Simulation failed:", err);
//     }
//   };

//   // Existing Search Debounce & Event Tracking
//   useEffect(() => {
//     const delayDebounceFn = setTimeout(() => {
//       fetchTours();
      
//       if (search.trim()) {
//         trackEvent('search', undefined, { query: search });
//       }
//     }, 300);

//     return () => clearTimeout(delayDebounceFn);
//   }, [fetchTours, search]);

//   return (
//     <div className="space-y-6">
//       {/* Filters Bar */}
//       <div className="flex flex-wrap gap-4 items-center justify-between bg-white p-4 rounded-xl border shadow-sm">
//         <div className="relative flex-1 max-w-md">
//           <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
//           <input
//             type="text"
//             placeholder="Search tours by name..."
//             className="w-full pl-10 pr-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 transition text-gray-900"
//             value={search}
//             onChange={(e) => {
//               setSearch(e.target.value);
//               setPage(1); 
//             }}
//           />
//         </div>
//         <div className="flex gap-2">
//           <button className="flex items-center gap-2 px-4 py-2 border rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 transition">
//             <Filter size={16} />
//             Categories
//           </button>
//         </div>
//       </div>

//       {/* Error State */}
//       {error && (
//         <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-100 rounded-xl text-red-600">
//           <AlertCircle size={20} />
//           <p className="text-sm font-medium">Error: {error}</p>
//           <button 
//             onClick={() => fetchTours()} 
//             className="ml-auto underline text-xs font-bold"
//           >
//             Retry
//           </button>
//         </div>
//       )}

//       {/* Tours Grid */}
//       {loading ? (
//         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
//           {[...Array(6)].map((_, i) => (
//             <div key={i} className="h-64 bg-gray-100 animate-pulse rounded-xl border"></div>
//           ))}
//         </div>
//       ) : data?.tours?.length === 0 ? (
//         <div className="flex flex-col items-center justify-center py-20 bg-white rounded-xl border border-dashed">
//           <p className="text-gray-500 font-medium">No tours found matching your criteria.</p>
//           <button 
//             onClick={() => { setSearch(''); setPage(1); }}
//             className="mt-2 text-blue-600 text-sm font-bold hover:underline"
//           >
//             Clear filters
//           </button>
//         </div>
//       ) : (
//         <>
//           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
//             {data?.tours.map((tour: any) => (
//               <div key={tour.id} className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow overflow-hidden group flex flex-col">
//                 <div className="p-5 flex-1">
//                   <div className="flex justify-between items-start mb-4">
//                     <span className="px-2 py-1 bg-blue-50 text-blue-600 text-[10px] font-bold uppercase rounded tracking-wider">
//                       {tour.category || 'General'}
//                     </span>
//                     <span className="text-xs text-gray-400">ID: {tour.id.slice(-6)}</span>
//                   </div>
//                   <h3 className="font-bold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors">
//                     {tour.name}
//                   </h3>
//                   <div className="flex justify-between items-end mt-6">
//                     <div>
//                       <p className="text-[10px] text-gray-500 uppercase font-semibold">Base Price</p>
//                       <p className="text-2xl font-black text-gray-900">${tour.basePrice}</p>
//                     </div>
//                     <div className="text-right">
//                       <p className="text-[10px] text-gray-500 uppercase font-semibold">Base Markup</p>
//                       <p className="text-lg font-bold text-green-600">+{tour.baseMarkup}%</p>
//                     </div>
//                   </div>
//                 </div>

//                 {/* Updated Interactive Section (Scan + Analytics + Simulation) */}
//                 <div className="px-5 py-3 bg-gray-50 border-t space-y-3">
//                   <div className="flex justify-between items-center">
//                     <div className="flex flex-col">
//                       <span className="text-[10px] text-gray-500 font-medium">
//                         {tour.availableSeats ?? 0} seats left
//                       </span>
//                       <button 
//                         className="text-[10px] font-bold text-blue-600 hover:underline text-left mt-0.5"
//                         onClick={() => trackEvent('view_tour', tour.id)}
//                       >
//                         View Details
//                       </button>
//                     </div>
                    
//                     <div className="flex gap-2">
//                       <button 
//                         onClick={() => simulateTraffic(tour.id)}
//                         className="flex items-center gap-1 text-[10px] font-bold border border-gray-300 text-gray-600 px-2 py-1.5 rounded hover:bg-gray-100 transition"
//                         title="Simulate 5 views and 2 searches"
//                       >
//                         <Zap size={10} className="text-yellow-500 fill-yellow-500" />
//                         Simulate
//                       </button>

//                       <button 
//                         onClick={() => scanCompetitors(tour.id)}
//                         disabled={scanResults[tour.id] === 'loading'}
//                         className="flex items-center gap-1.5 text-[10px] font-bold bg-gray-900 text-white px-3 py-1.5 rounded hover:bg-gray-800 transition disabled:bg-gray-500"
//                       >
//                         {scanResults[tour.id] === 'loading' && <Loader2 size={10} className="animate-spin" />}
//                         {scanResults[tour.id] === 'loading' ? 'Scanning...' : 'Scan Market'}
//                       </button>
//                     </div>
//                   </div>
                  
//                   {/* Price Gap Visualization */}
//                   {scanResults[tour.id] && scanResults[tour.id] !== 'loading' && scanResults[tour.id] !== 'error' && (
//                     <div className="pt-2 border-t border-gray-200 animate-in fade-in slide-in-from-top-1 duration-300">
//                       <div className="flex justify-between items-center">
//                         <p className="text-[10px] font-bold text-gray-400 uppercase">Market Gap</p>
//                         <p className={`text-xs font-black ${scanResults[tour.id].priceGap > 0 ? 'text-red-500' : 'text-green-500'}`}>
//                           {scanResults[tour.id].priceGap > 0 ? 'OVERPRICED' : 'COMPETITIVE'} ({scanResults[tour.id].priceGap > 0 ? '+' : ''}{(scanResults[tour.id].priceGap * 100).toFixed(1)}%)
//                         </p>
//                       </div>
//                     </div>
//                   )}

//                   {scanResults[tour.id] === 'error' && (
//                     <p className="text-[10px] text-red-500 font-medium italic">Market scan failed.</p>
//                   )}
//                 </div>
//               </div>
//             ))}
//           </div>

//           {/* Pagination */}
//           <div className="flex items-center justify-between mt-8 pb-8">
//             <p className="text-sm text-gray-500">
//               Showing {((page - 1) * 12) + 1} to {Math.min(page * 12, data?.pagination.total)} of {data?.pagination.total} tours
//             </p>
//             <div className="flex gap-2">
//               <button
//                 disabled={page === 1}
//                 onClick={() => setPage(p => p - 1)}
//                 className="p-2 border rounded-lg hover:bg-gray-50 disabled:opacity-50 transition"
//               >
//                 <ChevronLeft size={20} />
//               </button>
//               <button
//                 disabled={page >= data?.pagination.pages}
//                 onClick={() => setPage(p => p + 1)}
//                 className="p-2 border rounded-lg hover:bg-gray-50 disabled:opacity-50 transition"
//               >
//                 <ChevronRight size={20} />
//               </button>
//             </div>
//           </div>
//         </>
//       )}
//     </div>
//   );
// }