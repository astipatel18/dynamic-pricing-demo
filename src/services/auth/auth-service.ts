// src/services/auth/auth-service.ts
import bcrypt from 'bcryptjs';
import { connectDB } from '../../lib/db/mongodb';
import { User } from '../../models/schema';
import { signAccessToken, signRefreshToken } from '../../lib/auth/jwt';

export const AuthService = {
  /**
   * Registers a new user in the MongoDB database.
   */
  async register(
    email: string, 
    password: string, 
    role: 'B2C_USER' | 'B2B_AGENT' | 'ANALYST' | 'ADMIN'
  ) {
    // 1. Ensure DB connection
    await connectDB();

    // 2. Hash the password
    const hashedPassword = await bcrypt.hash(password, 12);
    
    // 3. Create the user
    const user = await User.create({
      email,
      passwordHash: hashedPassword,
      role
    });

    return { 
      id: user._id.toString(), 
      email: user.email, 
      role: user.role 
    };
  },

  /**
   * Validates credentials and returns access/refresh tokens.
   */
  async login(email: string, password: string) {
    // 1. Ensure DB connection
    await connectDB();

    // 2. Find user by email
    const user = await User.findOne({ email });
    if (!user) {
      throw new Error('Invalid credentials');
    }

    // 3. Compare password
    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      throw new Error('Invalid credentials');
    }

    // 4. Generate tokens (Convert _id to string for the JWT payload)
    const userId = user._id.toString();
    const accessToken = signAccessToken({ userId: userId, role: user.role });
    const refreshToken = signRefreshToken({ userId: userId });

    return {
      user: { 
        id: userId, 
        email: user.email, 
        role: user.role 
      },
      accessToken,
      refreshToken
    };
  }
};