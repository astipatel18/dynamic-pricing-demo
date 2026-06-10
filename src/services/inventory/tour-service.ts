// src/services/inventory/tour-service.ts
import { connectDB } from '../../lib/db/mongodb';
import { Tour } from '../../models/schema';

/**
 * TourService handles all business logic related to the Tour Inventory.
 * It uses .lean() for performance since these are read-heavy operations.
 */
export const TourService = {
  /**
   * Fetches tours with optional filtering and pagination.
   * @param filters - Search query, category, page, and limit
   */
  async getAllTours(filters: { 
    search?: string; 
    category?: string; 
    page?: number; 
    limit?: number; 
  } = {}) {
    await connectDB();

    const { 
      search = '', 
      category = '', 
      page = 1, 
      limit = 12 
    } = filters;

    const skip = (page - 1) * limit;

    // Build the MongoDB query object
    const query: any = {};

    if (search) {
      query.name = { $regex: search, $options: 'i' };
    }

    if (category) {
      query.category = category;
    }

    // Execute query and count in parallel for performance
    const [tours, total] = await Promise.all([
      Tour.find(query)
        .sort({ name: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Tour.countDocuments(query)
    ]);

    return {
      tours: tours.map((t: any) => ({
        ...t,
        id: t._id.toString(), // Normalize _id to id for the frontend
      })),
      pagination: {
        total,
        pages: Math.ceil(total / limit),
        currentPage: page,
        limit
      }
    };
  },

  /**
   * Fetches a single tour by its ID.
   * @param id - The MongoDB Object ID of the tour
   */
  async getTourById(id: string) {
    await connectDB();
    
    try {
      const tour = await Tour.findById(id).lean();
      if (!tour) return null;

      return {
        ...tour,
        id: (tour as any)._id.toString(),
      };
    } catch (error) {
      // Handles invalid MongoDB ObjectID format
      console.error(`[TourService] Error fetching tour ${id}:`, error);
      return null;
    }
  },

  /**
   * Updates a tour's markup. Usually called by the Rules Engine.
   */
  async updateTourMarkup(id: string, newMarkup: number) {
    await connectDB();
    return Tour.findByIdAndUpdate(
      id,
      { baseMarkup: newMarkup },
      { new: true }
    ).lean();
  }
};