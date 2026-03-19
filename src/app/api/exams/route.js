import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Question from '@/models/Question';

export async function GET() {
  await connectDB();
  try {
    const exams = await Question.distinct('examName');
    return NextResponse.json(exams);
  } catch (err) {
    return NextResponse.json({ error: 'Failed to fetch exams' }, { status: 500 });
  }
}

export async function DELETE(request) {
  await connectDB();
  const { searchParams } = new URL(request.url);
  const examName = searchParams.get('examName');
  if (!examName) {
    return NextResponse.json({ error: 'Missing examName' }, { status: 400 });
  }
  try {
    await Question.deleteMany({ examName });
    return NextResponse.json({ success: true, message: `Exam ${examName} and all its questions deleted.` });
  } catch (err) {
    return NextResponse.json({ error: 'Failed to delete exam' }, { status: 500 });
  }
}
