import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Question from '@/models/Question';

export async function GET(request) {
  await connectDB();
  const { searchParams } = new URL(request.url);
  const examName = searchParams.get('examName');
  
  try {
    const filter = examName ? { examName } : {};
    const questions = await Question.find(filter, '-correctAnswer');
    return NextResponse.json(questions);
  } catch (err) {
    return NextResponse.json({ error: 'Failed to fetch questions' }, { status: 500 });
  }
}
