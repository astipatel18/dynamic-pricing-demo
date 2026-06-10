// src/lib/analytics/tracker.ts
// Use 'import type' to prevent Mongoose/Node.js code from leaking into the browser
import type { EventType } from '../../models/schema';

/**
 * Global Tracking Utility
 * Fired from the frontend to log behavioral events into MongoDB.
 * 
 * Optimized for production:
 * 1. Handles Auth Tokens for Middleware pass-through.
 * 2. Uses defensive checks to prevent SSR crashes.
 * 3. Provides detailed console feedback for debugging.
 */
export const trackEvent = async (
  eventType: EventType, 
  tourId?: string, 
  metadata?: any
) => {
  try {
    // 1. Environment Check
    const isBrowser = typeof window !== 'undefined';
    if (!isBrowser) return;

    // 2. Auth Token Check
    // We retrieve the token from localStorage. 
    // Ensure 'auth-token' is set in src/app/login/page.tsx during login.
    const token = localStorage.getItem('auth-token');
    
    if (!token) {
      console.warn(`[Tracker] Skipping "${eventType}": No auth token found. Log in again to enable tracking.`);
      return;
    }

    // 3. Session Persistence
    let sessionId = localStorage.getItem('demo_session_id');
    if (!sessionId) {
      sessionId = 'sess_' + Math.random().toString(36).substring(7);
      localStorage.setItem('demo_session_id', sessionId);
    }

    // 4. Construct Payload
    const origin = window.location.origin;
    const payload = {
      tourId,
      eventType,
      sessionId,
      metadata: {
        ...metadata,
        path: window.location.pathname,
        timestamp: new Date().toISOString(),
        userAgent: navigator.userAgent,
        screen: `${window.screen.width}x${window.screen.height}`
      }
    };

    /**
     * 5. The Fetch Execution
     * We use await here to ensure the browser successfully establishes the connection
     * before the function finishes. This helps prevent the "Failed to fetch" error
     * caused by the browser dropping concurrent connections during a traffic spike.
     */
    const response = await fetch(`${origin}/api/analytics/events`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}` 
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error(
        `[Tracker] Server rejected event (${response.status}):`, 
        errorData.error || 'Check Middleware/Auth settings'
      );
    } else {
      // Success log - useful for confirming simulation is working
      // console.log(`[Tracker] Event Logged: ${eventType}`);
    }

  } catch (err: any) {
    /**
     * If you still see "Failed to fetch" here:
     * 1. Your server might have crashed.
     * 2. You might be firing too many requests at once (use the 50ms delay in your simulation).
     * 3. A browser extension (like AdBlock) might be blocking /api/analytics.
     */
    console.error("[Tracker] Network failure while logging event:", err.message);
  }
};





// // src/lib/analytics/tracker.ts
// // Use 'import type' to prevent Mongoose/Node.js code from leaking into the browser
// import type { EventType } from '../../models/schema';

// /**
//  * Global Tracking Utility
//  * Fired from the frontend to log behavioral events into MongoDB.
//  * Handled as "fire-and-forget" to ensure zero impact on User Experience.
//  */
// export const trackEvent = async (
//   eventType: EventType, 
//   tourId?: string, 
//   metadata?: any
// ) => {
//   try {
//     // 1. Check for browser environment to avoid SSR (Server Side Rendering) errors
//     const isBrowser = typeof window !== 'undefined';
//     if (!isBrowser) return;

//     // 2. Handle Authentication Token
//     // We retrieve the token saved during login to satisfy the Middleware security layer.
//     // If no token is found, we exit to prevent "Failed to fetch" errors caused by 401 rejections.
//     const token = localStorage.getItem('auth-token');
    
//     // NOTE: In a production environment, we might still track anonymous users,
//     // but since our Middleware protects the /api/analytics route, we must have a token.
//     if (!token) {
//       console.warn(`[Tracker] Skipping "${eventType}" event: User is not authenticated. Middleware would block this request.`);
//       return;
//     }

//     // 3. Handle Session ID
//     // Persistence ensures the "Intent Scoring" logic works across page refreshes.
//     let sessionId = localStorage.getItem('demo_session_id');
    
//     if (!sessionId) {
//       sessionId = 'sess_' + Math.random().toString(36).substring(7);
//       localStorage.setItem('demo_session_id', sessionId);
//     }

//     // 4. Prepare payload with rich metadata
//     // This data allows the DemandService and ScoringService to identify high-intent users.
//     const payload = {
//       tourId,
//       eventType,
//       sessionId,
//       metadata: {
//         ...metadata,
//         path: window.location.pathname,
//         timestamp: new Date().toISOString(),
//         userAgent: navigator.userAgent,
//         screenResolution: `${window.screen.width}x${window.screen.height}`,
//         language: navigator.language
//       }
//     };

//     // 5. Fire-and-forget the analytics request
//     // We do NOT 'await' this call in the main thread so the UI remains interactive.
//     // We include the Authorization header to pass through the Middleware.
//     fetch('/api/analytics/events', {
//       method: 'POST',
//       headers: { 
//         'Content-Type': 'application/json',
//         'Authorization': `Bearer ${token}` 
//       },
//       body: JSON.stringify(payload),
//     })
//     .then(async (res) => {
//       if (!res.ok) {
//         // If Middleware blocks it, we catch the error here without crashing the UI
//         const errorData = await res.json().catch(() => ({}));
//         console.error(`[Tracker] API Error (${res.status}):`, errorData.error || 'Event rejected by server');
        
//         if (res.status === 401) {
//           console.warn("[Tracker] Authentication expired or invalid. Please re-login to enable behavioral tracking.");
//         }
//       }
//     })
//     .catch(err => {
//       // This catches network-level failures (e.g. server down or connection refused)
//       console.error("[Tracker] Network failure while logging event:", err.message);
//     });

//   } catch (err) {
//     // Catch-all for logic errors within the tracker itself (e.g. localStorage blocked)
//     console.error("[Tracker] Utility Error:", err);
//   }
// };












// // src/lib/analytics/tracker.ts
// // Use 'import type' to prevent Mongoose/Node.js code from leaking into the browser
// import type { EventType } from '../../models/schema';

// /**
//  * Global Tracking Utility
//  * Fired from the frontend to log behavioral events into MongoDB.
//  * Handled as "fire-and-forget" to ensure zero impact on User Experience.
//  */
// export const trackEvent = async (
//   eventType: EventType, 
//   tourId?: string, 
//   metadata?: any
// ) => {
//   try {
//     // 1. Check for browser environment to avoid SSR (Server Side Rendering) errors
//     const isBrowser = typeof window !== 'undefined';
//     if (!isBrowser) return;

//     // 2. Handle Authentication Token
//     // We retrieve the token saved during login to satisfy the Middleware security layer.
//     // If no token is found, we exit to prevent "Failed to fetch" errors caused by 401 rejections.
//     const token = localStorage.getItem('auth-token');
//     if (!token) {
//       console.warn(`[Tracker] Skipping "${eventType}" event: User is not authenticated. Middleware would block this request.`);
//       return;
//     }

//     // 3. Handle Session ID
//     // Persistence ensures the "Intent Scoring" logic works across page refreshes.
//     let sessionId = localStorage.getItem('demo_session_id');
    
//     if (!sessionId) {
//       sessionId = 'sess_' + Math.random().toString(36).substring(7);
//       localStorage.setItem('demo_session_id', sessionId);
//     }

//     // 4. Prepare payload with rich metadata
//     const payload = {
//       tourId,
//       eventType,
//       sessionId,
//       metadata: {
//         ...metadata,
//         path: window.location.pathname,
//         timestamp: new Date().toISOString(),
//         userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown',
//         screenResolution: typeof window !== 'undefined' ? `${window.screen.width}x${window.screen.height}` : 'unknown'
//       }
//     };

//     // 5. Fire-and-forget the analytics request
//     // We do NOT 'await' this call so the UI remains interactive.
//     // We include the Authorization header to pass through the Middleware.
//     fetch('/api/analytics/events', {
//       method: 'POST',
//       headers: { 
//         'Content-Type': 'application/json',
//         'Authorization': `Bearer ${token}` 
//       },
//       body: JSON.stringify(payload),
//     })
//     .then(async (res) => {
//       if (!res.ok) {
//         const errorData = await res.json().catch(() => ({}));
//         console.error(`[Tracker] API Error (${res.status}):`, errorData.error || 'Event rejected by server');
        
//         if (res.status === 401) {
//           console.warn("[Tracker] Authentication expired. Event logging failed.");
//         }
//       }
//     })
//     .catch(err => {
//       // This catches network-level failures (e.g. server down or CORS issues)
//       console.error("[Tracker] Network failure while logging event:", err);
//     });

//   } catch (err) {
//     // Catch-all for logic errors within the tracker itself
//     console.error("[Tracker] Utility Error:", err);
//   }
// };