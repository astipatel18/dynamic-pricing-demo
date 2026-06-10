import { NextResponse } from 'next/server';
import { Tour } from '../../../../models/schema';
import { MarkupDecision } from '../../../../models/schema';
import { connectDB } from '../../../../lib/db/mongodb';

export async function POST(request: Request) {
  try {
    await connectDB();
    const { tourId, newMarkup, reason, decisionId } = await request.json();

    // 1. Update the Tour's active markup
    const updatedTour = await Tour.findByIdAndUpdate(
      tourId,
      { baseMarkup: newMarkup },
      { new: true }
    );

    // 2. Log the decision as 'APPLIED' for audit trails
    await MarkupDecision.create({
      tourId,
      suggestedMarkup: newMarkup,
      aiConfidence: 1.0, // Human override/approval is 100%
      reason: `Human Approved: ${reason}`,
      status: 'APPLIED',
      appliedMarkup: newMarkup
    });

    return NextResponse.json({ success: true, updatedMarkup: updatedTour.baseMarkup });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}