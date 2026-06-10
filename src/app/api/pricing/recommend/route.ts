import { NextResponse } from 'next/server';
import { RecommendationEngine } from '../../../../services/pricing/recommendation-engine';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const tourId = searchParams.get('tourId');

  if (!tourId) return NextResponse.json({ error: 'tourId required' }, { status: 400 });

  try {
    const recommendation = await RecommendationEngine.getRecommendation(tourId);
    return NextResponse.json(recommendation);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}