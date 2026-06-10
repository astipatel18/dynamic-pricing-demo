import { NextResponse } from 'next/server';
import { RecommendationEngine } from '../../../../services/pricing/recommendation-engine';
import { RulesEngine } from '../../../../services/pricing/rules-engine';
import { Tour } from '../../../../models/schema';

export async function POST(request: Request) {
  const apiKey = request.headers.get('x-api-key');
  if (apiKey !== process.env.AUTOMATION_API_KEY) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { tourId } = await request.json();
    const tour = await Tour.findById(tourId);
    if (!tour) throw new Error("Tour not found");

    // 1. Get AI Recommendation (Trigger Scrapers + Analytics)
    const advice = await RecommendationEngine.getRecommendation(tourId);
    
    // 2. Calculate Final Markup via Rules Engine
    const adjustment = advice.recommendation.suggestedAdjustment;
    const finalMarkup = RulesEngine.calculateFinalMarkup(tour.baseMarkup, adjustment);

    // 3. Logic Check: Does this need human approval?
    // Rule: If price change is > 15%, flag for human
    const changeMagnitude = Math.abs(adjustment);
    const requiresApproval = changeMagnitude > 15;

    return NextResponse.json({
      tourId,
      tourName: tour.name,
      currentMarkup: tour.baseMarkup,
      suggestedMarkup: finalMarkup,
      requiresApproval,
      reason: advice.recommendation.reasoning,
      signals: advice.signals
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}










// import { NextResponse } from 'next/server';
// import { RecommendationEngine } from '../../../../services/pricing/recommendation-engine';
// import { RulesEngine } from '../../../../services/pricing/rules-engine';
// import { Tour } from '../../../../models/schema';

// export async function POST(request: Request) {
//   const apiKey = request.headers.get('x-api-key');
//   if (apiKey !== process.env.AUTOMATION_API_KEY) {
//     return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
//   }

//   try {
//     const { tourId } = await request.json();
//     const tour = await Tour.findById(tourId);
//     if (!tour) throw new Error("Tour not found");

//     // 1. Get AI Recommendation (Trigger Scrapers + Analytics)
//     const advice = await RecommendationEngine.getRecommendation(tourId);
    
//     // 2. Calculate Final Markup via Rules Engine
//     const adjustment = advice.recommendation.suggestedAdjustment;
//     const finalMarkup = RulesEngine.calculateFinalMarkup(tour.baseMarkup, adjustment);

//     // 3. Logic Check: Does this need human approval?
//     // Rule: If price change is > 15%, flag for human
//     const changeMagnitude = Math.abs(adjustment);
//     const requiresApproval = changeMagnitude > 15;

//     return NextResponse.json({
//       tourId,
//       tourName: tour.name,
//       currentMarkup: tour.baseMarkup,
//       suggestedMarkup: finalMarkup,
//       requiresApproval,
//       reason: advice.recommendation.reasoning,
//       signals: advice.signals
//     });
//   } catch (error: any) {
//     return NextResponse.json({ error: error.message }, { status: 500 });
//   }
// }