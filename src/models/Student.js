import mongoose from 'mongoose';

const studentSchema = new mongoose.Schema({
  name: { type: String, required: true },
  rollNumber: { type: String, required: true },
  class: { type: String, required: true },
  section: { type: String, required: true },
  medium: { type: String, required: true }
});

export default mongoose.models.Student || mongoose.model('Student', studentSchema);
