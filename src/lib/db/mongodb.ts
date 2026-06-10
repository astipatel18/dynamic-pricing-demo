// src/lib/db/mongodb.ts
import mongoose from 'mongoose';

const MONGODB_URI = process.env.DATABASE_URL || "";

if (!MONGODB_URI) {
  throw new Error("Please define the DATABASE_URL environment variable");
}

export async function connectDB() {
  if (mongoose.connection.readyState >= 1) return;
  return mongoose.connect(MONGODB_URI);
}