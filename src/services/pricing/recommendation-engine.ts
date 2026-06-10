// src/services/pricing/recommendation-engine.ts
import { DemandService } from '../analytics/demand-service';
import { CompetitorService } from '../competitor/intelligence-service';
import { cache } from '../../lib/cache/memory-cache';

export const RecommendationEngine = {
  /**
   * Public entry point with Caching Layer.
   * Checks if a recommendation exists in memory before running the logic.
   */
  async getRecommendation(tourId: string) {
    const cacheKey = `recommendation_${tourId}`;
    
    // 1. Check Cache
    const cachedData = cache.get(cacheKey);
    if (cachedData) {
      console.log(`[Pricing Engine] Cache HIT for tour: ${tourId}`);
      return cachedData;
    }

    // 2. Cache MISS: Execute the core logic
    console.log(`[Pricing Engine] Cache MISS. Computing fresh recommendation for: ${tourId}`);
    const result = await this.calculateRecommendation(tourId);

    // 3. Store in cache for 10 minutes (600 seconds)
    cache.set(cacheKey, result, 600);
    
    return result;
  },

  /**
   * Internal Logic Engine: Merges multiple signals into a recommended adjustment.
   * AI NEVER controls the final price; it only suggests an 'adjustment'.
   */
  async calculateRecommendation(tourId: string) {
    // 1. Gather all signals in parallel
    const [demandData, competitorData] = await Promise.all([
      DemandService.getTourSignals(tourId),
      CompetitorService.scrapeAllForTour(tourId)
    ]);

    const { demandScore, scarcityScore } = demandData.scores;
    const { priceGap } = competitorData;

    let adjustment = 0;
    let reasons: string[] = [];

    // --- AI HEURISTIC LOGIC (Signals to Action) ---

    // Signal A: Competitor Gap
    // If we are much cheaper than the market (>10% gap), increase markup
    if (priceGap < -0.10) {
      adjustment += 3;
      reasons.push("Significant competitive advantage detected (we are >10% cheaper).");
    } 
    // If we are more expensive, decrease markup to capture volume
    else if (priceGap > 0.05) {
      adjustment -= 2;
      reasons.push("Price friction: We are currently priced above market leaders.");
    }

    // Signal B: Scarcity (Inventory)
    // If seats are almost gone (>80% full), increase markup (Yield Management)
    if (scarcityScore > 0.8) {
      adjustment += 5;
      reasons.push("High scarcity: Inventory is >80% sold out.");
    }

    // Signal C: Demand vs Conversion (The "Interest" signal)
    // If many people are searching but no one is buying, we might be too expensive
    if (demandScore > 60 && demandData.metrics.conversionRate < 0.02) {
      adjustment -= 4;
      reasons.push("High interest but low conversion suggests pricing resistance.");
    }

    // 2. Safety Layer (Module 11)
    // Clamp the adjustment to ensure AI doesn't go wild
    // Min adjustment: -10%, Max adjustment: +15%
    const safeAdjustment = Math.max(-10, Math.min(adjustment, 15));

    return {
      tourId,
      signals: {
        demandScore,
        scarcityScore,
        priceGap: (priceGap * 100).toFixed(1) + "%",
        conversionRate: (demandData.metrics.conversionRate * 100).toFixed(2) + "%"
      },
      recommendation: {
        suggestedAdjustment: safeAdjustment,
        confidence: 0.85, 
        reasoning: reasons.length > 0 ? reasons.join(" ") : "Market stable; no major adjustment needed."
      },
      updatedAt: new Date().toISOString()
    };
  }
};