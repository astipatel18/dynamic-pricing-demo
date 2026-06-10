// src/services/pricing/rules-engine.ts
import { Tour } from '../../models/schema';

export const RulesEngine = {
  /**
   * Final Markup Formula:
   * base_markup + ai_adjustment + scarcity_adjustment
   */
  calculateFinalMarkup(baseMarkup: number, aiAdjustment: number) {
    let finalMarkup = baseMarkup + aiAdjustment;

    // RULE 1: HARD CLAMPS (Operational Safety)
    const MIN_MARKUP = 5;  // Never go below 5% profit
    const MAX_MARKUP = 40; // Never gouge above 40%

    if (finalMarkup < MIN_MARKUP) finalMarkup = MIN_MARKUP;
    if (finalMarkup > MAX_MARKUP) finalMarkup = MAX_MARKUP;

    return parseFloat(finalMarkup.toFixed(2));
  },

  calculateFinalPrice(basePrice: number, markupPercent: number) {
    return parseFloat((basePrice * (1 + markupPercent / 100)).toFixed(2));
  }
};