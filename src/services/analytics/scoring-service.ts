// src/services/analytics/scoring-service.ts
import { connectDB } from '../../lib/db/mongodb';
import { AnalyticsEvent, IAnalyticsEvent } from '../../models/schema';

export const ScoringService = {
  /**
   * Calculates behavioral scores for a specific session.
   * Formula source: Project Module 3 Requirements.
   */
  async calculateUserScores(sessionId: string) {
    await connectDB();

    // 1. Fetch all events for this session from MongoDB
    const events = (await AnalyticsEvent.find({ sessionId })) as IAnalyticsEvent[];

    // 2. Initialize counters - Property names now strictly match EventType union
    const eventCounts = {
      search: 0,
      view_tour: 0,
      wishlist: 0,
      checkout_start: 0,
      compare_tour: 0,
      low_price_sort: 0,
      add_to_cart: 0,
      booking_complete: 0
    };

    // 3. Aggregate counts in a single pass (O(n) complexity)
    events.forEach((event) => {
      switch (event.eventType) {
        case 'search': eventCounts.search++; break;
        case 'view_tour': eventCounts.view_tour++; break;
        case 'wishlist': eventCounts.wishlist++; break;
        case 'checkout_start': eventCounts.checkout_start++; break;
        case 'compare_tour': eventCounts.compare_tour++; break;
        case 'low_price_sort': eventCounts.low_price_sort++; break;
        case 'add_to_cart': eventCounts.add_to_cart++; break;
        case 'booking_complete': eventCounts.booking_complete++; break;
      }
    });

    // 4. Intent Score Formula:
    // (searches × 5) + (views × 15) + (wishlist × 25) + (checkout_start × 40)
    const intentScore =
      eventCounts.search * 5 +
      eventCounts.view_tour * 15 +
      eventCounts.wishlist * 25 +
      eventCounts.checkout_start * 40;

    // 5. Price Sensitivity Score Formula:
    // (compare_count × 20) + (low_price_sort × 30)
    const priceSensitivityScore =
      eventCounts.compare_tour * 20 + 
      eventCounts.low_price_sort * 30;

    // 6. Generate Response
    return {
      sessionId,
      stats: eventCounts,
      scores: {
        intentScore,
        priceSensitivityScore,
      },
      segments: {
        isHighIntent: intentScore > 100,
        isBargainHunter: priceSensitivityScore > 50,
        isFirstTimeVisitor: events.length <= 3,
        isVIP: intentScore > 500,
        hasAbandonedCart: eventCounts.checkout_start > 0 && eventCounts.booking_complete === 0
      },
      updatedAt: new Date().toISOString()
    };
  }
};