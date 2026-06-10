import { ScoringService } from '../analytics/scoring-service';

export const IncentiveEngine = {
  async getIncentiveForSession(sessionId: string) {
    const sessionData = await ScoringService.calculateUserScores(sessionId);
    const { scores, segments } = sessionData;

    // Default: No incentive
    let offer = null;

    // 1. Bargain Hunter Logic
    // High sensitivity + moderate intent = Needs a push to convert
    if (segments.isBargainHunter && scores.intentScore > 40) {
      offer = {
        type: 'COUPON',
        code: 'SAVE10NOW',
        discount: '10%',
        headline: 'Exclusive Deal Found!',
        message: 'We noticed you’re comparing prices. Here is a 10% discount to help you decide.'
      };
    }

    // 2. Abandoned Cart Recovery Logic
    else if (segments.hasAbandonedCart) {
      offer = {
        type: 'URGENCY',
        code: 'FINISH5',
        discount: '5%',
        headline: 'Complete Your Booking',
        message: 'Your spot is still reserved! Use this code in the next 30 minutes to save 5%.'
      };
    }

    // 3. VIP / High Intent Logic
    else if (segments.isVIP) {
      offer = {
        type: 'LOYALTY',
        code: 'VIPUPGRADE',
        discount: 'FREE_TRANSFER',
        headline: 'VIP Benefit Unlocked',
        message: 'As a frequent traveler, we’ve added a complimentary airport transfer to your next booking.'
      };
    }

    return {
      sessionId,
      segment: segments,
      activeOffer: offer
    };
  }
};