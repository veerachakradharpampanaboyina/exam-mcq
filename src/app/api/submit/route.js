import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Question from '@/models/Question';
import Result from '@/models/Result';

export async function POST(request) {
  await connectDB();
  try {
    const { studentDetails, answers } = await request.json();
    const examName = studentDetails.examName || 'Default Exam';
    const questions = await Question.find({ examName });
    
    let score = 0;
    const evaluatedAnswers = [];

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      const studentAns = answers[i] ? answers[i].toUpperCase() : "";
      const isCorrect = studentAns === q.correctAnswer;
      
      if (isCorrect) score += q.marks || 1;
      
      evaluatedAnswers.push({
        q: q.question,
        student: studentAns,
        correct: q.correctAnswer
      });
    }

    const { name, rollNumber, class: studentClass, section, medium } = studentDetails;

    const newResult = new Result({
      name,
      rollNumber,
      class: studentClass,
      section,
      medium,
      examName,
      score,
      total: questions.length,
      answers: evaluatedAnswers
    });

    await newResult.save();

    return NextResponse.json({
      success: true,
      result: {
        score,
        total: questions.length,
        answers: evaluatedAnswers
      }
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Failed to submit result' }, { status: 500 });
  }
}
