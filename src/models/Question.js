import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema({
  question: { type: String, required: true },
  options: { type: [String], required: true },
  correctAnswer: { type: String, required: true },
  marks: { type: Number, default: 1 },
  examName: { type: String, required: true, default: 'Default Exam' },
  imageUrl: { type: String }
});

export default mongoose.models.Question || mongoose.model('Question', questionSchema);
