import { NextResponse } from 'next/server';

export async function POST(request) {
  const { email, password } = await request.json();
  
  if (email === 'teacher@mcq.com' && password === 'password123') {
    return NextResponse.json({ 
      success: true, 
      message: 'Logged in successfully', 
      token: 'mock-jwt-token' 
    });
  } else {
    return NextResponse.json({ 
      success: false, 
      message: 'Invalid credentials' 
    }, { status: 401 });
  }
}
