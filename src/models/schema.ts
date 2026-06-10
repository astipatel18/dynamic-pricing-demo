// src/models/schema.ts
import mongoose, { Schema, model, models, Document } from 'mongoose';

/**
 * 1. STRICT TYPE DEFINITIONS
 * This prevents "string not comparable to type" errors in services.
 */
export type EventType = 
  | 'search' 
  | 'view_tour' 
  | 'wishlist' 
  | 'compare_tour' 
  | 'add_to_cart' 
  | 'checkout_start' 
  | 'booking_complete' 
  | 'low_price_sort';

export type UserRole = 'ADMIN' | 'ANALYST' | 'B2B_AGENT' | 'B2C_USER';
export type DecisionStatus = 'PENDING' | 'APPLIED' | 'REJECTED';
export type ProviderName = 'viator' | 'klook' | 'getyourguide';
export type JobStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
export type JobType = 'MARKET_SCAN' | 'ANALYTICS_AGGREGATION';

/**
 * 2. TYPESCRIPT INTERFACES (Extending Document)
 */
export interface IUser extends Document {
  email: string;
  passwordHash: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}

export interface ITour extends Document {
  name: string;
  description: string;
  category: string;
  basePrice: number;
  baseMarkup: number;
  availableSeats: number;
  totalCapacity: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface IAnalyticsEvent extends Document {
  tourId?: mongoose.Types.ObjectId;
  eventType: EventType;
  sessionId: string;
  userId?: string;
  metadata: any;
  createdAt: Date;
}

export interface ICompetitorPrice extends Document {
  tourId: mongoose.Types.ObjectId;
  provider: ProviderName;
  price: number;
  scrapedAt: Date;
}

export interface IMarkupDecision extends Document {
  tourId: mongoose.Types.ObjectId;
  suggestedMarkup: number;
  aiConfidence: number;
  reason: string;
  status: DecisionStatus;
  appliedMarkup?: number;
  metadata?: {
    demandScore: number;
    competitorGap: number;
    scarcityScore: number;
    userIntentScore?: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface IJob extends Document {
  type: JobType;
  payload: any;
  status: JobStatus;
  attempts: number;
  error?: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * 3. MONGOOSE SCHEMAS
 */

const UserSchema = new Schema<IUser>({
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  role: { 
    type: String, 
    enum: ['ADMIN', 'ANALYST', 'B2B_AGENT', 'B2C_USER'], 
    default: 'B2C_USER' 
  }
}, { timestamps: true });

const TourSchema = new Schema<ITour>({
  name: { type: String, required: true },
  description: String,
  category: String,
  basePrice: { type: Number, required: true },
  baseMarkup: { type: Number, default: 12 },
  availableSeats: { type: Number, default: 20 },
  totalCapacity: { type: Number, default: 20 },
}, { timestamps: true });

const EventSchema = new Schema<IAnalyticsEvent>({
  tourId: { type: Schema.Types.ObjectId, ref: 'Tour' },
  eventType: { 
    type: String, 
    required: true,
    enum: ['search', 'view_tour', 'wishlist', 'compare_tour', 'add_to_cart', 'checkout_start', 'booking_complete', 'low_price_sort']
  },
  sessionId: { type: String, required: true },
  userId: String,
  metadata: { type: Schema.Types.Mixed, default: {} }
}, { timestamps: true });

const CompetitorSchema = new Schema<ICompetitorPrice>({
  tourId: { type: Schema.Types.ObjectId, ref: 'Tour', required: true },
  provider: { 
    type: String, 
    required: true, 
    enum: ['viator', 'klook', 'getyourguide'] 
  },
  price: { type: Number, required: true },
  scrapedAt: { type: Date, default: Date.now }
});

const MarkupDecisionSchema = new Schema<IMarkupDecision>({
  tourId: { type: Schema.Types.ObjectId, ref: 'Tour', required: true },
  suggestedMarkup: { type: Number, required: true },
  aiConfidence: { type: Number, required: true },
  reason: { type: String, required: true },
  status: { 
    type: String, 
    enum: ['PENDING', 'APPLIED', 'REJECTED'], 
    default: 'PENDING' 
  },
  appliedMarkup: Number,
  metadata: { type: Schema.Types.Mixed, default: {} }
}, { timestamps: true });

const JobSchema = new Schema<IJob>({
  type: { 
    type: String, 
    required: true,
    enum: ['MARKET_SCAN', 'ANALYTICS_AGGREGATION']
  },
  payload: { type: Schema.Types.Mixed, required: true },
  status: { 
    type: String, 
    default: 'PENDING', 
    enum: ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED'] 
  },
  attempts: { type: Number, default: 0 },
  error: String
}, { timestamps: true });

/**
 * 4. EXPORT MODELS
 * Uses singleton pattern to prevent re-compilation errors during Next.js Hot Reloading.
 */
export const User = models.User || model<IUser>('User', UserSchema);
export const Tour = models.Tour || model<ITour>('Tour', TourSchema);
export const AnalyticsEvent = models.AnalyticsEvent || model<IAnalyticsEvent>('AnalyticsEvent', EventSchema);
export const CompetitorPrice = models.CompetitorPrice || model<ICompetitorPrice>('CompetitorPrice', CompetitorSchema);
export const MarkupDecision = models.MarkupDecision || model<IMarkupDecision>('MarkupDecision', MarkupDecisionSchema);
export const Job = models.Job || model<IJob>('Job', JobSchema);