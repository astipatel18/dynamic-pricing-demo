"use client";
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '../../lib/store/auth-store';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Login failed');
      }

      /**
       * --- FIX: PERSISTENCE FOR BACKGROUND UTILITIES ---
       * We save the token to localStorage so that 'src/lib/analytics/tracker.ts' 
       * and 'src/components/DynamicOffer.tsx' can access it. 
       * 
       * Plain JS files cannot access the Zustand React hook directly, 
       * so localStorage acts as the bridge for the Authorization header.
       */
      if (typeof window !== 'undefined') {
        localStorage.setItem('auth-token', data.accessToken);
      }

      // Update global state for UI components and layouts
      setAuth(data.user, data.accessToken);
      
      // Navigate to the operational dashboard
      router.push('/dashboard'); 
    } catch (err: any) {
      console.error("[LOGIN_PAGE_ERROR]:", err.message);
      setError(err.message);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-md space-y-8 rounded-2xl bg-white p-10 shadow-xl border border-gray-100">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">
            Travel Engine <span className="text-blue-600">AI</span>
          </h2>
          <p className="mt-2 text-sm text-gray-500 font-medium">
            Internal Pricing & Revenue Management
          </p>
        </div>
        
        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          {error && (
            <div className="rounded-lg bg-red-50 p-3 text-sm text-red-500 border border-red-100 animate-in fade-in slide-in-from-top-1 duration-300">
              {error}
            </div>
          )}
          
          <div className="space-y-4">
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1 tracking-widest">
                System Email
              </label>
              <input
                type="email"
                required
                className="w-full rounded-lg border border-gray-300 px-4 py-3 text-gray-900 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all placeholder:text-gray-300"
                placeholder="admin@travel.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1 tracking-widest">
                Password
              </label>
              <input
                type="password"
                required
                className="w-full rounded-lg border border-gray-300 px-4 py-3 text-gray-900 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all placeholder:text-gray-300"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full rounded-lg bg-gray-900 py-4 text-white font-bold hover:bg-blue-600 transition-all shadow-lg active:scale-[0.98]"
          >
            Authenticate
          </button>

          <div className="flex flex-col items-center gap-2 pt-4">
            <div className="h-px w-12 bg-gray-200"></div>
            <p className="text-[10px] text-gray-400 font-medium uppercase tracking-tighter">
              Secure Environment • Next.js 15
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}









// "use client";
// import { useState } from 'react';
// import { useRouter } from 'next/navigation';
// import { useAuthStore } from '../../lib/store/auth-store';

// export default function LoginPage() {
//   const [email, setEmail] = useState('');
//   const [password, setPassword] = useState('');
//   const [error, setError] = useState('');
//   const router = useRouter();
//   const setAuth = useAuthStore((state) => state.setAuth);

//   const handleSubmit = async (e: React.FormEvent) => {
//     e.preventDefault();
//     setError('');

//     try {
//       const res = await fetch('/api/auth/login', {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ email, password }),
//       });

//       const data = await res.json();
      
//       if (!res.ok) {
//         throw new Error(data.error || 'Login failed');
//       }

//       /**
//        * --- FIX: PERSISTENCE FOR TRACKER ---
//        * Save the accessToken to localStorage for the trackEvent utility.
//        * Since the tracker is a plain JS file, it cannot access the Zustand store directly.
//        * This allows background analytics calls to bypass the middleware auth check.
//        */
//       if (typeof window !== 'undefined') {
//         localStorage.setItem('auth-token', data.accessToken);
//       }

//       // Update global Zustand state for UI components
//       setAuth(data.user, data.accessToken);
      
//       // Redirect to the protected dashboard
//       router.push('/dashboard'); 
//     } catch (err: any) {
//       console.error("Login Error:", err.message);
//       setError(err.message);
//     }
//   };

//   return (
//     <div className="flex min-h-screen items-center justify-center bg-gray-50">
//       <div className="w-full max-w-md space-y-8 rounded-xl bg-white p-10 shadow-lg border border-gray-100">
//         <div className="text-center">
//           <h2 className="text-3xl font-extrabold text-gray-900">
//             Travel Engine AI
//           </h2>
//           <p className="mt-2 text-sm text-gray-600">Sign in to your internal account</p>
//         </div>
        
//         <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
//           {error && (
//             <div className="rounded-lg bg-red-50 p-3 text-sm text-red-500 border border-red-100 animate-in fade-in slide-in-from-top-1">
//               {error}
//             </div>
//           )}
          
//           <div className="space-y-4">
//             <div>
//               <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">
//                 Email Address
//               </label>
//               <input
//                 type="email"
//                 required
//                 className="w-full rounded-md border border-gray-300 px-3 py-2.5 text-gray-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition"
//                 placeholder="admin@travel.com"
//                 value={email}
//                 onChange={(e) => setEmail(e.target.value)}
//               />
//             </div>
            
//             <div>
//               <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">
//                 Password
//               </label>
//               <input
//                 type="password"
//                 required
//                 className="w-full rounded-md border border-gray-300 px-3 py-2.5 text-gray-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition"
//                 placeholder="••••••••"
//                 value={password}
//                 onChange={(e) => setPassword(e.target.value)}
//               />
//             </div>
//           </div>

//           <button
//             type="submit"
//             className="w-full rounded-md bg-blue-600 py-3 text-white font-bold hover:bg-blue-700 transition-colors shadow-lg shadow-blue-100"
//           >
//             Sign in
//           </button>

//           <div className="text-center">
//             <p className="text-xs text-gray-500">
//               Pricing Engine v1.0.4 • Operational
//             </p>
//           </div>
//         </form>
//       </div>
//     </div>
//   );
// }















// // src/app/login/page.tsx
// "use client";
// import { useState } from 'react';
// import { useRouter } from 'next/navigation';
// import { useAuthStore } from '../../lib/store/auth-store';

// export default function LoginPage() {
//   const [email, setEmail] = useState('');
//   const [password, setPassword] = useState('');
//   const [error, setError] = useState('');
//   const router = useRouter();
//   const setAuth = useAuthStore((state) => state.setAuth);

//   const handleSubmit = async (e: React.FormEvent) => {
//     e.preventDefault();
//     setError('');

//     try {
//       const res = await fetch('/api/auth/login', {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ email, password }),
//       });

//       const data = await res.json();
      
//       if (!res.ok) {
//         throw new Error(data.error || 'Login failed');
//       }

//       // --- NEW LOGIC START ---
//       // Save the accessToken to localStorage for the trackEvent utility
//       // This allows background analytics calls to bypass the middleware auth check
//       if (typeof window !== 'undefined') {
//         localStorage.setItem('auth-token', data.accessToken);
//       }
//       // --- NEW LOGIC END ---

//       // Update global Zustand state
//       setAuth(data.user, data.accessToken);
      
//       // Redirect to the protected dashboard
//       router.push('/dashboard'); 
//     } catch (err: any) {
//       console.error("Login Error:", err.message);
//       setError(err.message);
//     }
//   };

//   return (
//     <div className="flex min-h-screen items-center justify-center bg-gray-50">
//       <div className="w-full max-w-md space-y-8 rounded-xl bg-white p-10 shadow-lg border border-gray-100">
//         <div className="text-center">
//           <h2 className="text-3xl font-extrabold text-gray-900">
//             Travel Engine AI
//           </h2>
//           <p className="mt-2 text-sm text-gray-600">Sign in to your internal account</p>
//         </div>
        
//         <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
//           {error && (
//             <div className="rounded-lg bg-red-50 p-3 text-sm text-red-500 border border-red-100 animate-in fade-in slide-in-from-top-1">
//               {error}
//             </div>
//           )}
          
//           <div className="space-y-4">
//             <div>
//               <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">
//                 Email Address
//               </label>
//               <input
//                 type="email"
//                 required
//                 className="w-full rounded-md border border-gray-300 px-3 py-2.5 text-gray-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition"
//                 placeholder="admin@travel.com"
//                 value={email}
//                 onChange={(e) => setEmail(e.target.value)}
//               />
//             </div>
            
//             <div>
//               <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">
//                 Password
//               </label>
//               <input
//                 type="password"
//                 required
//                 className="w-full rounded-md border border-gray-300 px-3 py-2.5 text-gray-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition"
//                 placeholder="••••••••"
//                 value={password}
//                 onChange={(e) => setPassword(e.target.value)}
//               />
//             </div>
//           </div>

//           <button
//             type="submit"
//             className="w-full rounded-md bg-blue-600 py-3 text-white font-bold hover:bg-blue-700 transition-colors shadow-lg shadow-blue-100"
//           >
//             Sign in
//           </button>

//           <div className="text-center">
//             <p className="text-xs text-gray-500">
//               Pricing Engine v1.0.4 • Operational
//             </p>
//           </div>
//         </form>
//       </div>
//     </div>
//   );
// }











// // src/app/login/page.tsx
// "use client";
// import { useState } from 'react';
// import { useRouter } from 'next/navigation';
// import { useAuthStore } from '../../lib/store/auth-store';

// export default function LoginPage() {
//   const [email, setEmail] = useState('');
//   const [password, setPassword] = useState('');
//   const [error, setError] = useState('');
//   const router = useRouter();
//   const setAuth = useAuthStore((state) => state.setAuth);

//   const handleSubmit = async (e: React.FormEvent) => {
//     e.preventDefault();
//     setError('');

//     try {
//       const res = await fetch('/api/auth/login', {
//         method: 'POST',
//         body: JSON.stringify({ email, password }),
//       });

//       const data = await res.json();
//       if (!res.ok) throw new Error(data.error || 'Login failed');

//       setAuth(data.user, data.accessToken);
//       router.push('/dashboard'); // We will create this next
//     } catch (err: any) {
//       setError(err.message);
//     }
//   };

//   return (
//     <div className="flex min-h-screen items-center justify-center bg-gray-50">
//       <div className="w-full max-w-md space-y-8 rounded-xl bg-white p-10 shadow-lg">
//         <h2 className="text-center text-3xl font-extrabold text-gray-900">
//           Travel Engine AI
//         </h2>
//         <p className="text-center text-sm text-gray-600">Sign in to your account</p>
        
//         <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
//           {error && <div className="rounded bg-red-50 p-2 text-sm text-red-500">{error}</div>}
//           <div className="space-y-4">
//             <input
//               type="email"
//               required
//               className="w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 focus:border-blue-500 focus:ring-blue-500"
//               placeholder="Email address"
//               value={email}
//               onChange={(e) => setEmail(e.target.value)}
//             />
//             <input
//               type="password"
//               required
//               className="w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 focus:border-blue-500 focus:ring-blue-500"
//               placeholder="Password"
//               value={password}
//               onChange={(e) => setPassword(e.target.value)}
//             />
//           </div>
//           <button
//             type="submit"
//             className="w-full rounded-md bg-blue-600 py-2 text-white hover:bg-blue-700 transition-colors"
//           >
//             Sign in
//           </button>
//         </form>
//       </div>
//     </div>
//   );
// }