import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Result from '@/models/Result';

export async function GET(request) {
  await connectDB();
  const { searchParams } = new URL(request.url);
  const examName = searchParams.get('examName');
  
  try {
    const filter = examName ? { examName } : {};
    const results = await Result.find(filter).sort({ createdAt: -1 });
    return NextResponse.json(results);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch results' }, { status: 500 });
  }
}
