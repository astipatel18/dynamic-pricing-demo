import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import * as jose from 'jose';

/**
 * Middleware: The Security Gatekeeper
 * Supports Dual-Auth: 
 * 1. API Key (For local n8n / automation server-to-server)
 * 2. JWT (For browser-based users on the dashboard)
 */
export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // 1. Define the protected routes
  const isProtected = 
    pathname.startsWith('/api/pricing') || 
    pathname.startsWith('/api/analytics') ||
    pathname.startsWith('/api/automation');

  if (!isProtected) {
    return NextResponse.next();
  }

  // 2. Extract Authentication Credentials
  const authHeader = request.headers.get('authorization');
  const apiKeyHeader = request.headers.get('x-api-key');
  const token = authHeader?.split(' ')[1];

  // --- STRATEGY A: AUTOMATION API KEY CHECK (Fast Path) ---
  // If the request comes from n8n with the correct x-api-key, allow it immediately.
  const masterApiKey = process.env.AUTOMATION_API_KEY;
  
  if (apiKeyHeader && masterApiKey && apiKeyHeader === masterApiKey) {
    console.log(`[Middleware] ✅ Authorized via API KEY: Access to ${pathname}`);
    return NextResponse.next();
  }

  // --- STRATEGY B: JWT TOKEN CHECK ---
  // If no valid API key, we require a Bearer Token for human users.
  if (!token) {
    console.warn(`[Middleware] ❌ Blocked: Missing Token or API Key for ${pathname}`);
    return NextResponse.json(
      { error: 'Unauthorized: Missing valid credentials' }, 
      { status: 401 }
    );
  }

  try {
    const secretKey = process.env.JWT_SECRET;
    if (!secretKey) {
      console.error("[Middleware] 🚨 CRITICAL: JWT_SECRET not found in .env");
      return NextResponse.json({ error: 'Server configuration error' }, { status: 500 });
    }

    // Verify the token using jose (Edge-compatible)
    const encodedSecret = new TextEncoder().encode(secretKey);
    const { payload } = await jose.jwtVerify(token, encodedSecret);

    // Logging for traceability
    console.log(`[Middleware] ✅ Authorized via JWT: User[${payload.role}] accessing ${pathname}`);

    return NextResponse.next();

  } catch (error: any) {
    console.error(`[Middleware] ❌ Auth Failed for ${pathname}:`, error.message);
    
    // Check specifically for expired tokens to help frontend handle refresh
    const isExpired = error.code === 'ERR_JWT_EXPIRED';
    
    return NextResponse.json(
      { 
        error: isExpired ? 'Token expired' : 'Invalid credentials', 
        details: error.message 
      }, 
      { status: 401 }
    );
  }
}

/**
 * CONFIG: Matcher
 * Only run middleware on these specific API paths to keep performance high.
 */
export const config = {
  matcher: [
    '/api/pricing/:path*',
    '/api/analytics/:path*',
    '/api/automation/:path*',
  ],
};












// import { NextResponse } from 'next/server';
// import type { NextRequest } from 'next/server';
// import * as jose from 'jose';

// /**
//  * Middleware: The Security Gatekeeper
//  * Now supports Dual-Auth: JWT (Users) and API Key (Automation/n8n)
//  */
// export async function middleware(request: NextRequest) {
//   const pathname = request.nextUrl.pathname;

//   // 1. Define the protected routes
//   // We protect pricing, analytics, and the new automation endpoints.
//   const isProtected = 
//     pathname.startsWith('/api/pricing') || 
//     pathname.startsWith('/api/analytics') ||
//     pathname.startsWith('/api/automation');

//   if (!isProtected) {
//     return NextResponse.next();
//   }

//   // 2. Extract Authentication Credentials
//   const authHeader = request.headers.get('authorization');
//   const apiKey = request.headers.get('x-api-key');
//   const token = authHeader?.split(' ')[1];

//   // --- STRATEGY A: AUTOMATION API KEY CHECK ---
//   // If the request provides a valid X-API-KEY, we bypass JWT checks.
//   // This is the preferred method for local n8n workflows.
//   if (apiKey && process.env.AUTOMATION_API_KEY && apiKey === process.env.AUTOMATION_API_KEY) {
//     console.log(`[Middleware] Authorized via API KEY: Access to ${pathname}`);
//     return NextResponse.next();
//   }

//   // --- STRATEGY B: JWT TOKEN CHECK ---
//   // If no API Key, we fallback to standard JWT verification for dashboard users.
//   if (!token) {
//     console.warn(`[Middleware] Blocking unauthorized request (No Token/API Key) to: ${pathname}`);
//     return NextResponse.json(
//       { error: 'Unauthorized: Missing valid credentials' }, 
//       { status: 401 }
//     );
//   }

//   try {
//     const secretKey = process.env.JWT_SECRET;
//     if (!secretKey) {
//       console.error("[Middleware] CRITICAL ERROR: JWT_SECRET is not defined in .env");
//       return NextResponse.json({ error: 'Server configuration error' }, { status: 500 });
//     }

//     // Verify the token using jose (Edge-compatible)
//     const encodedSecret = new TextEncoder().encode(secretKey);
//     const { payload } = await jose.jwtVerify(token, encodedSecret);

//     // Robust Logging: Extract user role from payload
//     console.log(`[Middleware] Authorized via JWT: ${payload.role} access to ${pathname}`);

//     return NextResponse.next();

//   } catch (error: any) {
//     console.error(`[Middleware] Auth Failed for ${pathname}:`, error.message);
//     return NextResponse.json(
//       { error: 'Invalid or expired credentials', details: error.message }, 
//       { status: 401 }
//     );
//   }
// }

// /**
//  * CONFIG: Matcher
//  * Updated to include the automation path.
//  */
// export const config = {
//   matcher: [
//     '/api/pricing/:path*',
//     '/api/analytics/:path*',
//     '/api/automation/:path*',
//   ],
// };