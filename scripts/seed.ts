// scripts/seed.ts
import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User, Tour } from '../src/models/schema';

async function seed() {
  await mongoose.connect(process.env.DATABASE_URL!);
  
  console.log("Cleaning DB...");
  await User.deleteMany({});
  await Tour.deleteMany({});

  const password = await bcrypt.hash('password123', 10);
  
  console.log("Seeding Users...");
  await User.create([
    { email: 'admin@travel.com', passwordHash: password, role: 'ADMIN' },
    { email: 'user@travel.com', passwordHash: password, role: 'B2C_USER' }
  ]);

  console.log("Seeding 120 Tours...");
  const tours = [];
  for(let i=1; i<=120; i++) {
    tours.push({
      name: `Global Tour #${i}`,
      description: "Production demo tour.",
      category: i % 2 === 0 ? 'Adventure' : 'Cultural',
      basePrice: Math.floor(Math.random() * 500) + 100,
      baseMarkup: 12,
      availableSeats: 20,
      totalCapacity: 20
    });
  }
  await Tour.insertMany(tours);

  console.log("✅ MongoDB Seed Complete!");
  process.exit();
}

seed();