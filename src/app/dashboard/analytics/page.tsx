"use client";
import { useEffect, useState } from 'react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell
} from 'recharts';
import { MousePointer2, ShoppingCart, CheckCircle, AlertOctagon, TrendingDown } from 'lucide-react';

export default function AnalyticsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/analytics/dashboard')
      .then(res => res.json())
      .then(d => {
        setData(d);
        setLoading(false);
      })
      .catch(err => {
        console.error("Analytics fetch error:", err);
        setLoading(false);
      });
  }, []);

  if (loading) return <div className="p-10 text-center text-gray-500">Aggregating behavioral data...</div>;

  // Defensive Check: If data is missing or malformed, show a friendly empty state instead of crashing
  if (!data || !data.funnel) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <div className="p-4 bg-gray-100 rounded-full text-gray-400">
           <TrendingDown size={48} />
        </div>
        <p className="text-gray-500 font-medium text-center max-w-xs">
          No analytics data available yet. Try simulating some traffic in the Tour Inventory to see results!
        </p>
      </div>
    );
  }

  // Safely extract counts with fallbacks to 0
  const viewCount = data.funnel?.['view_tour'] || 0;
  const bookingCount = data.funnel?.['booking_complete'] || 0;
  const conversionRate = viewCount > 0 ? ((bookingCount / viewCount) * 100).toFixed(1) : "0.0";

  const funnelData = [
    { name: 'Searches', value: data.funnel?.['search'] || 0, fill: '#3B82F6' },
    { name: 'Views', value: viewCount, fill: '#60A5FA' },
    { name: 'Checkout', value: data.funnel?.['checkout_start'] || 0, fill: '#F59E0B' },
    { name: 'Bookings', value: bookingCount, fill: '#10B981' },
  ];

  return (
    <div className="space-y-8 pb-10">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatCard 
          title="Total Views" 
          value={viewCount} 
          icon={<MousePointer2 size={20}/>} 
          color="text-blue-600" 
        />
        <StatCard 
          title="Conversion Rate" 
          value={conversionRate + "%"} 
          icon={<CheckCircle size={20}/>} 
          color="text-green-600" 
        />
        <StatCard 
          title="Total Bookings" 
          value={bookingCount} 
          icon={<ShoppingCart size={20}/>} 
          color="text-purple-600" 
        />
        <StatCard 
          title="Pricing Alerts" 
          value={data.frictionTours?.length || 0} 
          icon={<AlertOctagon size={20}/>} 
          color="text-red-600" 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Main Traffic Trend */}
        <div className="bg-white p-6 rounded-2xl border shadow-sm">
          <h3 className="font-bold text-gray-800 mb-6">Traffic vs. Bookings (Last 7 Days)</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.dailyStats || []}>
                <defs>
                  <linearGradient id="colorViews" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                <XAxis dataKey="_id" fontSize={10} axisLine={false} tickLine={false} />
                <YAxis fontSize={10} axisLine={false} tickLine={false} />
                <Tooltip />
                <Area type="monotone" dataKey="views" stroke="#3B82F6" strokeWidth={2} fillOpacity={1} fill="url(#colorViews)" />
                <Area type="monotone" dataKey="bookings" stroke="#10B981" strokeWidth={2} fill="#10B981" fillOpacity={0.1} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Conversion Funnel */}
        <div className="bg-white p-6 rounded-2xl border shadow-sm">
          <h3 className="font-bold text-gray-800 mb-6">Engagement Funnel</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={funnelData} layout="vertical">
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" fontSize={12} axisLine={false} tickLine={false} width={80} />
                <Tooltip cursor={{fill: 'transparent'}} />
                <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={30}>
                  {funnelData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Pricing Friction Alert Table */}
      <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
        <div className="p-6 border-b bg-red-50 flex items-center gap-3">
          <TrendingDown className="text-red-600" />
          <div>
            <h3 className="font-bold text-red-900">Pricing Friction Alerts</h3>
            <p className="text-xs text-red-700">Tours with high traffic but significantly low conversion rates.</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-50 text-[10px] uppercase font-bold text-gray-500 tracking-widest">
              <tr>
                <th className="px-6 py-4">Tour Name</th>
                <th className="px-6 py-4 text-center">Traffic (Views)</th>
                <th className="px-6 py-4 text-center">Conversion</th>
                <th className="px-6 py-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {data.frictionTours?.length > 0 ? (
                data.frictionTours.map((tour: any, i: number) => (
                  <tr key={i} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 font-medium text-gray-900">{tour.name}</td>
                    <td className="px-6 py-4 text-center text-gray-600">{tour.views}</td>
                    <td className="px-6 py-4 text-center font-bold text-red-600">{tour.conversion}</td>
                    <td className="px-6 py-4 text-right">
                      <span className="px-2 py-1 bg-red-100 text-red-700 text-[10px] font-bold rounded">PRICE RESISTANCE</span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="px-6 py-10 text-center text-gray-400 text-sm italic">
                    No significant friction detected in current market traffic.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, color }: any) {
  return (
    <div className="bg-white p-6 rounded-2xl border shadow-sm flex items-center justify-between">
      <div>
        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">{title}</p>
        <p className={`text-2xl font-black ${color}`}>{value || 0}</p>
      </div>
      <div className={`p-3 rounded-xl bg-gray-50 ${color}`}>{icon}</div>
    </div>
  );
}













// "use client";
// import { useEffect, useState } from 'react';
// import { 
//   AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
//   BarChart, Bar, Cell
// } from 'recharts';
// import { MousePointer2, ShoppingCart, CheckCircle, AlertOctagon, TrendingDown } from 'lucide-react';

// export default function AnalyticsPage() {
//   const [data, setData] = useState<any>(null);
//   const [loading, setLoading] = useState(true);

//   useEffect(() => {
//     fetch('/api/analytics/dashboard')
//       .then(res => res.json())
//       .then(d => {
//         setData(d);
//         setLoading(false);
//       });
//   }, []);

//   if (loading) return <div className="p-10 text-center text-gray-500">Aggregating behavioral data...</div>;

//   const funnelData = [
//     { name: 'Searches', value: data.funnel['search'] || 0, fill: '#3B82F6' },
//     { name: 'Views', value: data.funnel['view_tour'] || 0, fill: '#60A5FA' },
//     { name: 'Checkout', value: data.funnel['checkout_start'] || 0, fill: '#F59E0B' },
//     { name: 'Bookings', value: data.funnel['booking_complete'] || 0, fill: '#10B981' },
//   ];

//   return (
//     <div className="space-y-8 pb-10">
//       {/* Top KPI Cards */}
//       <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
//         <StatCard title="Total Views" value={data.funnel['view_tour']} icon={<MousePointer2 size={20}/>} color="text-blue-600" />
//         <StatCard title="Conversion Rate" value={((data.funnel['booking_complete'] / data.funnel['view_tour']) * 100).toFixed(1) + "%"} icon={<CheckCircle size={20}/>} color="text-green-600" />
//         <StatCard title="Total Bookings" value={data.funnel['booking_complete']} icon={<ShoppingCart size={20}/>} color="text-purple-600" />
//         <StatCard title="Pricing Alerts" value={data.frictionTours.length} icon={<AlertOctagon size={20}/>} color="text-red-600" />
//       </div>

//       <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
//         {/* Main Traffic Trend */}
//         <div className="bg-white p-6 rounded-2xl border shadow-sm">
//           <h3 className="font-bold text-gray-800 mb-6">Traffic vs. Bookings (Last 7 Days)</h3>
//           <div className="h-[300px]">
//             <ResponsiveContainer width="100%" height="100%">
//               <AreaChart data={data.dailyStats}>
//                 <defs>
//                   <linearGradient id="colorViews" x1="0" y1="0" x2="0" y2="1">
//                     <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.1}/>
//                     <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
//                   </linearGradient>
//                 </defs>
//                 <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
//                 <XAxis dataKey="_id" fontSize={10} axisLine={false} tickLine={false} />
//                 <YAxis fontSize={10} axisLine={false} tickLine={false} />
//                 <Tooltip />
//                 <Area type="monotone" dataKey="views" stroke="#3B82F6" strokeWidth={2} fillOpacity={1} fill="url(#colorViews)" />
//                 <Area type="monotone" dataKey="bookings" stroke="#10B981" strokeWidth={2} fill="#10B981" fillOpacity={0.1} />
//               </AreaChart>
//             </ResponsiveContainer>
//           </div>
//         </div>

//         {/* Conversion Funnel */}
//         <div className="bg-white p-6 rounded-2xl border shadow-sm">
//           <h3 className="font-bold text-gray-800 mb-6">Engagement Funnel</h3>
//           <div className="h-[300px]">
//             <ResponsiveContainer width="100%" height="100%">
//               <BarChart data={funnelData} layout="vertical">
//                 <XAxis type="number" hide />
//                 <YAxis dataKey="name" type="category" fontSize={12} axisLine={false} tickLine={false} width={80} />
//                 <Tooltip cursor={{fill: 'transparent'}} />
//                 <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={30}>
//                   {funnelData.map((entry, index) => (
//                     <Cell key={`cell-${index}`} fill={entry.fill} />
//                   ))}
//                 </Bar>
//               </BarChart>
//             </ResponsiveContainer>
//           </div>
//         </div>
//       </div>

//       {/* Pricing Friction Alert Table */}
//       <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
//         <div className="p-6 border-b bg-red-50 flex items-center gap-3">
//           <TrendingDown className="text-red-600" />
//           <div>
//             <h3 className="font-bold text-red-900">Pricing Friction Alerts</h3>
//             <p className="text-xs text-red-700">Tours with high traffic but significantly low conversion rates.</p>
//           </div>
//         </div>
//         <table className="w-full text-left">
//           <thead className="bg-gray-50 text-[10px] uppercase font-bold text-gray-500 tracking-widest">
//             <tr>
//               <th className="px-6 py-4">Tour Name</th>
//               <th className="px-6 py-4 text-center">Traffic (Views)</th>
//               <th className="px-6 py-4 text-center">Conversion</th>
//               <th className="px-6 py-4 text-right">Status</th>
//             </tr>
//           </thead>
//           <tbody className="divide-y">
//             {data.frictionTours.map((tour: any, i: number) => (
//               <tr key={i} className="hover:bg-gray-50 transition-colors">
//                 <td className="px-6 py-4 font-medium text-gray-900">{tour.name}</td>
//                 <td className="px-6 py-4 text-center text-gray-600">{tour.views}</td>
//                 <td className="px-6 py-4 text-center font-bold text-red-600">{tour.conversion}</td>
//                 <td className="px-6 py-4 text-right">
//                   <span className="px-2 py-1 bg-red-100 text-red-700 text-[10px] font-bold rounded">PRICE RESISTANCE</span>
//                 </td>
//               </tr>
//             ))}
//           </tbody>
//         </table>
//       </div>
//     </div>
//   );
// }

// function StatCard({ title, value, icon, color }: any) {
//   return (
//     <div className="bg-white p-6 rounded-2xl border shadow-sm flex items-center justify-between">
//       <div>
//         <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">{title}</p>
//         <p className={`text-2xl font-black ${color}`}>{value || 0}</p>
//       </div>
//       <div className={`p-3 rounded-xl bg-gray-50 ${color}`}>{icon}</div>
//     </div>
//   );
// }