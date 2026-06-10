// src/app/api/analytics/session/[id]/route.ts
import { NextResponse } from 'next/server';
import { ScoringService } from '../../../../../services/analytics/scoring-service';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const scores = await ScoringService.calculateUserScores(id);
    return NextResponse.json(scores);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}