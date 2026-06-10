// src/services/analytics/demand-service.ts
import { connectDB } from '../../lib/db/mongodb';
import { AnalyticsEvent, Tour, ITour } from '../../models/schema';

export const DemandService = {
  async getTourSignals(tourId: string) {
    await connectDB();
    const tour = await Tour.findById(tourId) as ITour | null;
    if (!tour) throw new Error("Tour not found");

    // 1. Calculate Demand Score
    // Look at events in the last 24 hours
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    
    const [views, searches, bookings] = await Promise.all([
      AnalyticsEvent.countDocuments({ tourId, eventType: 'view_tour', createdAt: { $gte: oneDayAgo } }),
      AnalyticsEvent.countDocuments({ tourId, eventType: 'search', createdAt: { $gte: oneDayAgo } }),
      // Note: We'll simulate bookings in the next step, for now it's 0 or real counts
      AnalyticsEvent.countDocuments({ tourId, eventType: 'booking_complete', createdAt: { $gte: oneDayAgo } }),
    ]);

    // Formula: bookings / (views + 1) to avoid division by zero
    const conversionRate = bookings / (views || 1);
    
    // Formula: demand_score = searches * (1 - conversion_rate)
    // High score means many people are looking but few are buying (potential pricing friction)
    const demandScore = (views + searches) * (1 - conversionRate);

    // 2. Calculate Scarcity Score
    // Formula: 1 - (available / total)
    const scarcityScore = 1 - (tour.availableSeats / tour.totalCapacity);

    return {
      tourId,
      metrics: {
        views,
        bookings,
        conversionRate: parseFloat(conversionRate.toFixed(4)),
      },
      scores: {
        demandScore: parseFloat(demandScore.toFixed(2)),
        scarcityScore: parseFloat(scarcityScore.toFixed(2)),
      },
      interpretation: {
        isHighDemand: demandScore > 50,
        isScarce: scarcityScore > 0.7,
        needsDiscount: scarcityScore < 0.3 && demandScore < 10
      }
    };
  }
};