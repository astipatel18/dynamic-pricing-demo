// src/app/api/auth/register/route.ts
import { NextResponse } from 'next/server';
import { AuthService } from '../../../../services/auth/auth-service';

export async function POST(request: Request) {
  try {
    const { email, password, role } = await request.json();
    
    // In a real production app, you'd restrict who can create 'ADMIN' or 'ANALYST' accounts.
    // For this demo, we allow it for setup.
    const user = await AuthService.register(email, password, role);

    return NextResponse.json({ message: 'User created', user }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}