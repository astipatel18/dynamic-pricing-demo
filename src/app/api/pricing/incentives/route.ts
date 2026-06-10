import { NextResponse } from 'next/server';
import { IncentiveEngine } from '../../../../services/pricing/incentive-engine';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const sessionId = searchParams.get('sessionId');

  if (!sessionId) return NextResponse.json({ error: 'Session ID required' }, { status: 400 });

  try {
    const result = await IncentiveEngine.getIncentiveForSession(sessionId);
    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}