import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Question from '@/models/Question';

export async function PATCH(request, { params }) {
  await connectDB();
  const { id } = await params;
  try {
    const body = await request.json();
    const updated = await Question.findByIdAndUpdate(id, body, { new: true });
    if (!updated) return NextResponse.json({ error: 'Question not found' }, { status: 404 });
    return NextResponse.json({ success: true, question: updated });
  } catch (err) {
    return NextResponse.json({ error: 'Failed to update question' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  await connectDB();
  const { id } = await params;
  try {
    const deleted = await Question.findByIdAndDelete(id);
    if (!deleted) return NextResponse.json({ error: 'Question not found' }, { status: 404 });
    return NextResponse.json({ success: true, message: 'Question deleted successfully' });
  } catch (err) {
    return NextResponse.json({ error: 'Failed to delete question' }, { status: 500 });
  }
}
