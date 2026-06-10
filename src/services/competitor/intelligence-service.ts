// src/services/competitor/intelligence-service.ts
import { connectDB } from '../../lib/db/mongodb';
import { CompetitorPrice, Tour, ITour } from '../../models/schema';

// Types for the scraped response from our Mock API
interface ScrapedPrice {
  provider: string;
  tourId: string;
  price: number; // This will hold the mapped 'competitorPrice'
  currency: string;
  availability: 'AVAILABLE' | 'SOLD_OUT';
  scrapedAt: string;
}

export const CompetitorService = {
  // Platforms we simulate
  providers: ['viator', 'klook', 'getyourguide'],

  /**
   * Orchestrator: Scrapes prices, saves them, and returns an analysis 
   * against our current internal price.
   */
  async scrapeAllForTour(tourId: string) {
    await connectDB();

    // 1. Get our internal tour data
    const tour = await Tour.findById(tourId) as ITour | null;
    if (!tour) throw new Error("Internal Tour not found");

    // 2. Fetch prices from external (mock) providers in parallel
    const externalPrices = await this.fetchCompetitorPrices(tourId);

    if (externalPrices.length === 0) {
      throw new Error("Failed to fetch any competitor prices. Check if dev server is running.");
    }

    // 3. Calculate our current selling price
    const ourPrice = tour.basePrice * (1 + (tour.baseMarkup || 12) / 100);

    // 4. Identify the cheapest market competitor that is actually available
    const availablePrices = externalPrices
      .filter(p => p.availability === 'AVAILABLE')
      .map(p => p.price);
    
    const cheapestMarketPrice = availablePrices.length > 0 
      ? Math.min(...availablePrices) 
      : Math.min(...externalPrices.map(p => p.price));

    // 5. Calculate the Price Gap
    const priceGap = this.calculatePriceGap(ourPrice, cheapestMarketPrice);

    return {
      tourId,
      tourName: tour.name,
      ourPrice: parseFloat(ourPrice.toFixed(2)),
      ourCurrentPrice: parseFloat(ourPrice.toFixed(2)),
      cheapestMarketPrice,
      priceGap,
      scrapes: externalPrices,
      providerBreakdown: externalPrices
    };
  },

  /**
   * Hits the internal Mock API endpoints in parallel.
   * Maps 'competitorPrice' from API response to 'price' for our DB and Logic.
   */
  async fetchCompetitorPrices(tourId: string): Promise<ScrapedPrice[]> {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

    const results = await Promise.allSettled(
      this.providers.map(async (provider) => {
        const res = await fetch(
          `${baseUrl}/api/mock-competitor/${provider}?tourId=${tourId}`,
          { 
            cache: 'no-store',
            headers: { 'Content-Type': 'application/json' }
          }
        );
        
        if (!res.ok) throw new Error(`${provider} failed`);
        return res.json();
      })
    );

    // Filter for successful responses and MAP THE DATA CORRECTLY
    const prices: ScrapedPrice[] = results
      .filter((r): r is PromiseFulfilledResult<any> => r.status === 'fulfilled')
      .map((r) => {
        const data = r.value;
        return {
          provider: data.provider,
          tourId: data.tourId,
          // FIX: Your Mock API returns 'competitorPrice', 
          // but your DB and Interface expect 'price'
          price: data.competitorPrice, 
          currency: data.currency,
          availability: data.availability,
          scrapedAt: data.scrapedAt
        };
      });

    // Persist to MongoDB for historical trend analysis
    if (prices.length > 0) {
      await CompetitorPrice.insertMany(
        prices.map((p) => ({
          tourId: p.tourId,
          provider: p.provider,
          price: p.price, // Now valid and populated
          scrapedAt: new Date(p.scrapedAt)
        }))
      );
    }

    return prices;
  },

  /**
   * Formula: (Our Price - Competitor Price) / Competitor Price
   */
  calculatePriceGap(ourPrice: number, competitorPrice: number): number {
    if (!competitorPrice || competitorPrice === 0) return 0;
    const gap = (ourPrice - competitorPrice) / competitorPrice;
    return Math.round(gap * 10000) / 10000;
  }
};









// // src/services/competitor/intelligence-service.ts
// import { connectDB } from '../../lib/db/mongodb';
// import { CompetitorPrice, Tour, ITour } from '../../models/schema';

// // Types for the scraped response from our Mock API
// interface ScrapedPrice {
//   provider: string;
//   tourId: string;
//   price: number; // Matches the mock-competitor API response
//   currency: string;
//   availability: 'AVAILABLE' | 'SOLD_OUT';
//   scrapedAt: string;
// }

// export const CompetitorService = {
//   // Platforms we simulate
//   providers: ['viator', 'klook', 'getyourguide'],

//   /**
//    * Orchestrator: Scrapes prices, saves them, and returns an analysis 
//    * against our current internal price.
//    * Named 'scrapeAllForTour' to match API route expectations.
//    */
//   async scrapeAllForTour(tourId: string) {
//     await connectDB();

//     // 1. Get our internal tour data with explicit typing to fix TS errors
//     const tour = await Tour.findById(tourId) as ITour | null;
//     if (!tour) throw new Error("Internal Tour not found");

//     // 2. Fetch prices from external (mock) providers in parallel
//     const externalPrices = await this.fetchCompetitorPrices(tourId);

//     if (externalPrices.length === 0) {
//       throw new Error("Failed to fetch any competitor prices. Check if dev server is running.");
//     }

//     // 3. Calculate our current selling price
//     // Formula: Base Price + Markup %
//     const ourPrice = tour.basePrice * (1 + (tour.baseMarkup || 12) / 100);

//     // 4. Identify the cheapest market competitor that is actually available
//     const availablePrices = externalPrices
//       .filter(p => p.availability === 'AVAILABLE')
//       .map(p => p.price);
    
//     // Fallback to any price if none are marked 'AVAILABLE' (safety check)
//     const cheapestMarketPrice = availablePrices.length > 0 
//       ? Math.min(...availablePrices) 
//       : Math.min(...externalPrices.map(p => p.price));

//     // 5. Calculate the Price Gap using the formula: (Our - Comp) / Comp
//     const priceGap = this.calculatePriceGap(ourPrice, cheapestMarketPrice);

//     return {
//       tourId,
//       tourName: tour.name,
//       ourPrice: parseFloat(ourPrice.toFixed(2)), // For backward compatibility with routes
//       ourCurrentPrice: parseFloat(ourPrice.toFixed(2)),
//       cheapestMarketPrice,
//       priceGap, // e.g. 0.05 for +5%
//       scrapes: externalPrices, // For backward compatibility with intelligence route
//       providerBreakdown: externalPrices
//     };
//   },

//   /**
//    * Hits the internal Mock API endpoints in parallel.
//    * Uses Promise.allSettled so one slow/failing provider doesn't kill the job.
//    */
//   async fetchCompetitorPrices(tourId: string): Promise<ScrapedPrice[]> {
//     const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

//     const results = await Promise.allSettled(
//       this.providers.map(async (provider) => {
//         const res = await fetch(
//           `${baseUrl}/api/mock-competitor/${provider}?tourId=${tourId}`,
//           { 
//             cache: 'no-store',
//             headers: { 'Content-Type': 'application/json' }
//           }
//         );
        
//         if (!res.ok) throw new Error(`${provider} failed`);
//         return res.json();
//       })
//     );

//     // Filter for successful responses
//     const prices = results
//       .filter((r): r is PromiseFulfilledResult<ScrapedPrice> => r.status === 'fulfilled')
//       .map((r) => r.value);

//     // Persist to MongoDB for historical trend analysis
//     if (prices.length > 0) {
//       await CompetitorPrice.insertMany(
//         prices.map((p) => ({
//           tourId: p.tourId,
//           provider: p.provider,
//           price: p.price,
//           scrapedAt: new Date(p.scrapedAt)
//         }))
//       );
//     }

//     return prices;
//   },

//   /**
//    * Formula: (Our Price - Competitor Price) / Competitor Price
//    * Result rounded to 4 decimal points.
//    */
//   calculatePriceGap(ourPrice: number, competitorPrice: number): number {
//     if (!competitorPrice || competitorPrice === 0) return 0;
//     const gap = (ourPrice - competitorPrice) / competitorPrice;
//     return Math.round(gap * 10000) / 10000;
//   }
// };