import { NextResponse } from 'next/server';
import { connectDB } from '../../../../lib/db/mongodb';
import { AnalyticsEvent, Tour } from '../../../../models/schema';

export async function GET() {
  try {
    await connectDB();

    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    // 1. Aggregate Daily Traffic vs Bookings
    const dailyStats = await AnalyticsEvent.aggregate([
      { $match: { createdAt: { $gte: sevenDaysAgo } } },
      {
        $group: {
          _id: {
            day: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            type: "$eventType"
          },
          count: { $sum: 1 }
        }
      },
      {
        $group: {
          _id: "$_id.day",
          views: {
            $sum: { $cond: [{ $eq: ["$_id.type", "view_tour"] }, "$count", 0] }
          },
          bookings: {
            $sum: { $cond: [{ $eq: ["$_id.type", "booking_complete"] }, "$count", 0] }
          }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // 2. Conversion Funnel
    const funnel = await AnalyticsEvent.aggregate([
      {
        $group: {
          _id: "$eventType",
          count: { $sum: 1 }
        }
      }
    ]);

    // 3. Identify Top "Pricing Friction" Tours
    // High views + Low bookings = Friction
    const tours = await Tour.find().limit(100).lean();
    const frictionTours = await Promise.all(tours.map(async (t: any) => {
      const views = await AnalyticsEvent.countDocuments({ tourId: t._id, eventType: 'view_tour' });
      const bookings = await AnalyticsEvent.countDocuments({ tourId: t._id, eventType: 'booking_complete' });
      const conv = views > 0 ? (bookings / views) : 0;
      
      return {
        name: t.name,
        views,
        bookings,
        conversion: (conv * 100).toFixed(1) + "%",
        frictionScore: views > 10 && conv < 0.05 ? "HIGH" : "NORMAL"
      };
    }));

    return NextResponse.json({
      dailyStats,
      funnel: funnel.reduce((acc: any, curr: any) => {
        acc[curr._id] = curr.count;
        return acc;
      }, {}),
      frictionTours: frictionTours
        .filter(t => t.frictionScore === "HIGH")
        .sort((a, b) => b.views - a.views)
        .slice(0, 5)
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}