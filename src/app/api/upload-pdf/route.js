import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Question from '@/models/Question';
import { PDFParse } from 'pdf-parse';

export async function POST(request) {
  await connectDB();
  try {
    const contentType = request.headers.get('content-type') || '';
    let questions = [];
    let examName = '';
    let mode = 'replace';

    if (contentType.includes('application/json')) {
      const body = await request.json();
      mode = body.mode || 'append';
      questions = body.questions.map(q => ({
        question: q.question,
        options: q.options,
        correctAnswer: q.correctAnswer,
        marks: q.marks || 1,
        examName: q.examName,
        imageUrl: q.imageUrl || null
      }));
      examName = questions[0]?.examName;
    } else {
      const formData = await request.formData();
      const file = formData.get('pdf');
      if (!file) {
        return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      mode = formData.get('mode') || 'replace';
      const fileName = file.name;
      examName = fileName.replace('.pdf', '').replace('.json', '');

      if (fileName.endsWith('.json')) {
        try {
          const parsed = JSON.parse(buffer.toString('utf8'));
          if (Array.isArray(parsed)) {
            questions = parsed.map(q => ({
              question: q.question,
              options: q.options,
              correctAnswer: q.correctAnswer,
              marks: q.marks || 1,
              examName,
              imageUrl: q.imageUrl || null
            }));
          } else {
            return NextResponse.json({ error: 'JSON should be an array of questions' }, { status: 400 });
          }
        } catch (err) {
          return NextResponse.json({ error: 'Invalid JSON file format' }, { status: 400 });
        }
      } else {
        const pdfParser = new PDFParse({ data: buffer });
        const data = await pdfParser.getText();
        const text = data.text;
        const lines = text.split('\n').filter(line => line.trim() !== '');

        let currentQuestion = null;
        let currentOptions = [];
        let currentAnswer = null;

        const questionRegex = /^Q\d+:\s*(.*)/i;
        const optionRegex = /^([A-D])\.\s*(.*)/i;
        const answerRegex = /^Answer:\s*([A-D])/i;

        for (const line of lines) {
          const qMatch = line.match(questionRegex);
          if (qMatch) {
            if (currentQuestion && currentOptions.length > 0 && currentAnswer) {
              questions.push({
                question: currentQuestion,
                options: currentOptions,
                correctAnswer: currentAnswer,
                marks: 1,
                examName,
                imageUrl: null
              });
            }
            currentQuestion = qMatch[1].trim();
            currentOptions = [];
            currentAnswer = null;
            continue;
          }

          const oMatch = line.match(optionRegex);
          if (oMatch) {
             currentOptions.push(oMatch[2].trim());
             continue;
          }

          const aMatch = line.match(answerRegex);
          if (aMatch) {
             currentAnswer = aMatch[1].toUpperCase();
             continue;
          }
        }

        if (currentQuestion && currentOptions.length > 0 && currentAnswer) {
          questions.push({
            question: currentQuestion,
            options: currentOptions,
            correctAnswer: currentAnswer,
            marks: 1,
            examName,
            imageUrl: null
          });
        }
      }
    }

    if (questions.length === 0) {
      return NextResponse.json({ error: 'No valid questions found.' }, { status: 400 });
    }

    if (mode === 'replace' && examName) {
      await Question.deleteMany({ examName });
    }
    await Question.insertMany(questions);

    return NextResponse.json({ success: true, message: `${questions.length} questions updated for ${examName}.`, questions });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Internal server error during processing' }, { status: 500 });
  }
}
