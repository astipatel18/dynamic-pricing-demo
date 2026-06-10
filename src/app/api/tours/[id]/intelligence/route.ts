// src/app/api/tours/[id]/intelligence/route.ts
import { NextResponse } from 'next/server';
import { DemandService } from '../../../../../services/analytics/demand-service';
import { CompetitorService } from '../../../../../services/competitor/intelligence-service';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Fetch all signals in parallel
    const [demandData, competitorData] = await Promise.all([
      DemandService.getTourSignals(id),
      // We'll use the scraper logic but return latest from DB in a real app
      // For this demo, let's trigger a fresh scrape to see it live
      CompetitorService.scrapeAllForTour(id)
    ]);

    return NextResponse.json({
      tourId: id,
      timestamp: new Date().toISOString(),
      signals: {
        demand: demandData.scores.demandScore,
        scarcity: demandData.scores.scarcityScore,
        competitorGap: competitorData.priceGap,
        conversionRate: demandData.metrics.conversionRate
      },
      raw: {
        demandData,
        competitorData
      }
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}