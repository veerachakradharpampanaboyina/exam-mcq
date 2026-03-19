import mongoose from 'mongoose';

const resultSchema = new mongoose.Schema({
  name: { type: String, required: true },
  rollNumber: { type: String, required: true },
  class: { type: String, required: true },
  section: { type: String, required: true },
  medium: { type: String, required: true },
  score: { type: Number, required: true },
  total: { type: Number, required: true },
  examName: { type: String, required: true, default: 'Default Exam' },
  answers: [{
    q: String,
    student: String,
    correct: String
  }],
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.models.Result || mongoose.model('Result', resultSchema);
