import { NextResponse } from 'next/server';
import { AuthService } from '../../../../services/auth/auth-service';

export async function POST(request: Request) {
  try {
    // 1. Extract credentials from the request body
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' }, 
        { status: 400 }
      );
    }

    // 2. Use the MongoDB-powered AuthService to validate credentials and generate tokens
    // This service handles bcrypt comparison and MongoDB lookups
    const result = await AuthService.login(email, password);

    // 3. Create the response object
    const response = NextResponse.json({
      user: result.user,
      accessToken: result.accessToken
    });

    // 4. Set the Refresh Token in a secure HTTP-only cookie
    // This protects against XSS while allowing token rotation
    response.cookies.set('refreshToken', result.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60, // 7 days (matching the JWT expiry)
      path: '/', // Ensure it's available for all routes
    });

    return response;
  } catch (error: any) {
    // 5. Handle specific errors (e.g., 'Invalid credentials' from AuthService)
    console.error('[LOGIN_API_ERROR]:', error.message);
    
    return NextResponse.json(
      { error: error.message || 'Authentication failed' }, 
      { status: 401 }
    );
  }
}