// src/app/api/tours/route.ts
import { NextResponse } from 'next/server';
import { connectDB } from '../../../lib/db/mongodb';
import { Tour } from '../../../models/schema';

export async function GET(request: Request) {
  try {
    // 1. Ensure Database Connection
    await connectDB();

    // 2. Parse Query Parameters
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '12');
    const search = searchParams.get('search') || '';
    const category = searchParams.get('category') || ''; 
    const skip = (page - 1) * limit;

    console.log(`[API] Fetching MongoDB Tours: page=${page}, limit=${limit}, search="${search}", category="${category}"`);

    // 3. Build MongoDB Query Object
    const query: any = {};

    if (search) {
      // 'i' makes it case-insensitive
      query.name = { $regex: search, $options: 'i' };
    }

    if (category) {
      // In our Mongoose schema, category is a simple string
      query.category = category;
    }

    // 4. Execute queries in parallel for high performance
    const [tours, total] = await Promise.all([
      Tour.find(query)
        .sort({ name: 1 }) // Alphabetical sort
        .skip(skip)
        .limit(limit)
        .lean(), // lean() returns plain JS objects, much faster than Mongoose Documents
      Tour.countDocuments(query)
    ]);

    console.log(`[API] Success. Found ${tours.length} tours. Total in DB: ${total}`);

    // 5. Map _id to id for Frontend Compatibility
    // Mongoose uses _id, but our frontend expects id
    const formattedTours = tours.map((t: any) => ({
      ...t,
      id: t._id.toString(),
    }));

    // 6. Return Response
    return NextResponse.json({
      tours: formattedTours,
      pagination: {
        total,
        pages: Math.ceil(total / limit),
        currentPage: page
      }
    });

  } catch (error: any) {
    console.error("[API ERROR]:", error);
    return NextResponse.json(
      { error: 'Failed to fetch tours', details: error.message }, 
      { status: 500 }
    );
  }
}