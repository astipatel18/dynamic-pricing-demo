// src/app/api/mock-competitor/[provider]/route.ts
import { NextResponse } from 'next/server';
import { connectDB } from '../../../../lib/db/mongodb';
import { Tour } from '../../../../models/schema';

// Define interface for the Tour document to satisfy TypeScript
interface ITour {
  _id: any;
  name: string;
  basePrice: number;
  baseMarkup: number;
  availableSeats: number;
  totalCapacity: number;
}

type Params = Promise<{ provider: string }>;

export async function GET(
  request: Request,
  { params }: { params: Params }
) {
  // 1. Await params as required by Next.js 15
  const { provider } = await params;
  
  // 2. Extract tourId from query string (?tourId=...)
  const { searchParams } = new URL(request.url);
  const tourId = searchParams.get('tourId');

  if (!tourId) {
    return NextResponse.json({ error: 'Tour ID is required' }, { status: 400 });
  }

  try {
    // 3. Connect to MongoDB
    await connectDB();
    
    // 4. Fetch the tour using .lean() for faster, read-only performance
    const tour = await Tour.findById(tourId).lean() as ITour | null;

    if (!tour) {
      return NextResponse.json({ error: 'Tour not found' }, { status: 404 });
    }

    // 5. Simulate Real-World Latency (400ms - 1400ms)
    // This forces the calling system (n8n or our service) to handle async logic
    const latency = Math.floor(Math.random() * 1000) + 400;
    await new Promise((resolve) => setTimeout(resolve, latency));

    // 6. Simulate Flakiness (5% chance of simulated network failure)
    if (Math.random() < 0.05) {
      return NextResponse.json(
        { error: `Upstream service ${provider} is temporarily unavailable` }, 
        { status: 504 }
      );
    }

    // 7. Calculate Pricing Logic
    const currentMarkup = tour.baseMarkup ?? 12;
    const ourCurrentPrice = tour.basePrice * (1 + currentMarkup / 100);
    
    let variance = 0;
    const providerKey = provider.toLowerCase();

    /**
     * Simulation Personality:
     * Viator: Usually slightly above or below market.
     * Klook: Aggressively undercuts our price.
     * GetYourGuide: Positions as a premium provider.
     */
    if (providerKey === 'viator') {
      variance = (Math.random() * 0.1) - 0.05; // -5% to +5%
    } else if (providerKey === 'klook') {
      variance = (Math.random() * 0.1) - 0.08; // -8% to +2%
    } else if (providerKey === 'getyourguide') {
      variance = (Math.random() * 0.1) - 0.03; // -3% to +7%
    } else {
      variance = (Math.random() * 0.06) - 0.03; // Default +/- 3%
    }

    const competitorPrice = parseFloat((ourCurrentPrice * (1 + variance)).toFixed(2));

    // 8. Return the simulated response
    return NextResponse.json({
      provider: providerKey,
      tourId: tourId,
      competitorPrice: competitorPrice,
      currency: 'USD',
      availability: Math.random() > 0.15 ? 'AVAILABLE' : 'SOLD_OUT',
      scrapedAt: new Date().toISOString()
    });

  } catch (error: any) {
    console.error(`[MOCK_COMPETITOR_ERROR]:`, error.message);
    return NextResponse.json(
      { error: 'Internal Simulator Error', details: error.message }, 
      { status: 500 }
    );
  }
}