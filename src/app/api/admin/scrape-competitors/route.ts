// src/app/api/admin/scrape-competitors/route.ts
import { NextResponse } from 'next/server';
import { CompetitorService } from '../../../../services/competitor/intelligence-service';

/**
 * Admin API: Triggers a real-time market scan for a specific tour.
 * This endpoint orchestrates the scraping of mock competitors (Viator, Klook, GYG)
 * and calculates the price gap between our price and the market leader.
 */
export async function POST(request: Request) {
  try {
    // 1. Parse and validate the incoming request
    const body = await request.json();
    const { tourId } = body;

    if (!tourId) {
      return NextResponse.json(
        { error: 'tourId is required to perform a market scan' }, 
        { status: 400 }
      );
    }

    console.log(`[Scrape API] Initiating market scan for Tour ID: ${tourId}`);

    /**
     * 2. Execute the Scraper Orchestrator
     * This service method handles:
     * - Parallel fetching from mock competitors
     * - Calculation of our internal selling price
     * - Identification of the cheapest available competitor
     * - Gap analysis calculation
     * - Persistence of results to the database for history
     */
    const analysis = await CompetitorService.scrapeAllForTour(tourId);

    /**
     * 3. Return the analysis directly.
     * The frontend (Tours Dashboard) expects this structure to contain:
     * { tourId, tourName, ourCurrentPrice, cheapestMarketPrice, priceGap, providerBreakdown }
     */
    return NextResponse.json(analysis);

  } catch (error: any) {
    // 4. Robust error handling
    // We log the specific error on the server for debugging
    console.error("[Scrape API Error]:", error.message);

    // Return a clean error message to the UI
    return NextResponse.json(
      { 
        error: 'Market scan failed', 
        details: error.message,
        timestamp: new Date().toISOString() 
      }, 
      { status: 500 }
    );
  }
}












// // src/app/api/admin/scrape-competitors/route.ts
// import { NextResponse } from 'next/server';
// import { CompetitorService } from '../../../../services/competitor/intelligence-service';

// export async function POST(request: Request) {
//   try {
//     const { tourId } = await request.json();
//     if (!tourId) return NextResponse.json({ error: 'tourId required' }, { status: 400 });

//     // Call the newly named orchestrator
//     // const analysis = await CompetitorService.scrapeAndAnalyze(tourId);
//     const analysis = await CompetitorService.scrapeAllForTour(tourId);
    
//     return NextResponse.json(analysis);
//   } catch (error: any) {
//     console.error("Scrape API Error:", error.message);
//     return NextResponse.json({ error: error.message }, { status: 500 });
//   }
// }