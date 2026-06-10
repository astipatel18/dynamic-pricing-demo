"use client";
import { useEffect, useState } from 'react';
import { Tag, X, Zap, Gift } from 'lucide-react';

/**
 * DynamicOffer Component
 * 
 * Periodically checks the Incentive Engine to see if the user's behavioral
 * patterns (Module 3 & 8) have unlocked a personalized discount or reward.
 * Communicates with the protected /api/pricing/incentives endpoint.
 */
export default function DynamicOffer() {
  const [offer, setOffer] = useState<any>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    /**
     * checkIncentives function
     * Fetches personalized offers based on current session intent and sensitivity scores.
     */
    const checkIncentives = async () => {
      // 1. Retrieve identifiers from localStorage
      const sessionId = localStorage.getItem('demo_session_id');
      const token = localStorage.getItem('auth-token');

      // 2. Optimization: Exit early if not authenticated
      // This prevents the Middleware from logging unauthorized block messages.
      if (!sessionId || !token) return;

      try {
        const res = await fetch(`/api/pricing/incentives?sessionId=${sessionId}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            // --- FIX: SECURITY HEADER ---
            'Authorization': `Bearer ${token}`
          }
        });

        if (res.ok) {
          const data = await res.json();
          // Only show the popup if the engine returned an active offer
          if (data.activeOffer) {
            setOffer(data.activeOffer);
            setVisible(true);
          }
        } else if (res.status === 401) {
          console.warn("[DynamicOffer] Authentication expired. Please re-login.");
        }
      } catch (err) {
        console.error("[DynamicOffer] Fetch failed:", err);
      }
    };

    // 3. Initial check on mount
    checkIncentives();

    // 4. Polling Strategy
    // Check every 15 seconds to simulate real-time behavioral reaction as user browses.
    const interval = setInterval(checkIncentives, 15000);
    
    // Clean up interval on component unmount
    return () => clearInterval(interval);
  }, []);

  // Ensure component doesn't render empty space if no offer is present
  if (!visible || !offer) return null;

  return (
    <div className="fixed bottom-6 right-6 w-80 bg-white border-2 border-blue-500 rounded-2xl shadow-2xl p-6 animate-in slide-in-from-bottom-10 duration-500 z-50">
      {/* Close Button */}
      <button 
        onClick={() => setVisible(false)}
        className="absolute top-3 right-3 text-gray-400 hover:text-gray-600 transition-colors"
      >
        <X size={18} />
      </button>

      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 bg-blue-100 rounded-lg text-blue-600 shadow-sm">
          {offer.type === 'COUPON' ? <Tag size={20} /> : <Zap size={20} />}
        </div>
        <h4 className="font-bold text-gray-900 leading-tight">
          {offer.headline}
        </h4>
      </div>

      {/* Message Text */}
      <p className="text-xs text-gray-600 mb-4 leading-relaxed">
        {offer.message}
      </p>

      {/* Promo Code Box */}
      <div className="bg-blue-50 border border-dashed border-blue-300 rounded-lg p-3 text-center mb-4 group hover:bg-blue-100 transition-colors">
        <span className="text-[10px] text-blue-500 uppercase font-bold tracking-widest">
          Use Promo Code
        </span>
        <div className="text-lg font-black text-blue-700 tracking-widest uppercase">
          {offer.code}
        </div>
      </div>

      {/* Action Button */}
      <button 
        onClick={() => setVisible(false)}
        className="w-full bg-blue-600 text-white py-3 rounded-xl text-sm font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-100 active:scale-95"
      >
        {offer.type === 'LOYALTY' ? 'Claim Benefit' : 'Apply Discount'}
      </button>
      
      {/* Expiry / Urgency Label */}
      <p className="text-center text-[10px] text-gray-400 mt-3 font-medium">
        Offer expires in 30 minutes
      </p>
    </div>
  );
}










// "use client";
// import { useEffect, useState } from 'react';
// import { Tag, X, Zap, Gift } from 'lucide-react';

// export default function DynamicOffer() {
//   const [offer, setOffer] = useState<any>(null);
//   const [visible, setVisible] = useState(false);

//   useEffect(() => {
//     const checkIncentives = async () => {
//       const sessionId = localStorage.getItem('demo_session_id');
//       if (!sessionId) return;

//       const res = await fetch(`/api/pricing/incentives?sessionId=${sessionId}`);
//       const data = await res.json();

//       if (data.activeOffer) {
//         setOffer(data.activeOffer);
//         setVisible(true);
//       }
//     };

//     // Check every 15 seconds to simulate real-time behavioral reaction
//     const interval = setInterval(checkIncentives, 15000);
//     return () => clearInterval(interval);
//   }, []);

//   if (!visible || !offer) return null;

//   return (
//     <div className="fixed bottom-6 right-6 w-80 bg-white border-2 border-blue-500 rounded-2xl shadow-2xl p-6 animate-in slide-in-from-bottom-10 duration-500 z-50">
//       <button 
//         onClick={() => setVisible(false)}
//         className="absolute top-3 right-3 text-gray-400 hover:text-gray-600"
//       >
//         <X size={18} />
//       </button>

//       <div className="flex items-center gap-3 mb-4">
//         <div className="p-2 bg-blue-100 rounded-lg text-blue-600">
//           {offer.type === 'COUPON' ? <Tag size={20} /> : <Zap size={20} />}
//         </div>
//         <h4 className="font-bold text-gray-900">{offer.headline}</h4>
//       </div>

//       <p className="text-xs text-gray-600 mb-4 leading-relaxed">
//         {offer.message}
//       </p>

//       <div className="bg-blue-50 border border-dashed border-blue-300 rounded-lg p-3 text-center">
//         <span className="text-[10px] text-blue-500 uppercase font-bold">Use Promo Code</span>
//         <div className="text-lg font-black text-blue-700 tracking-widest">{offer.code}</div>
//       </div>

//       <button 
//         onClick={() => setVisible(false)}
//         className="w-full mt-4 bg-blue-600 text-white py-2 rounded-xl text-sm font-bold hover:bg-blue-700 transition"
//       >
//         Claim Reward
//       </button>
//     </div>
//   );
// }