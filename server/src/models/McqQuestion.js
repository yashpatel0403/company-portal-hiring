const mongoose = require('mongoose');

const mcqQuestionSchema = new mongoose.Schema(
  {
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'JobPosting',
      required: true,
      index: true,
    },
    questionText: { type: String, required: true, trim: true },
    options: {
      type: [String],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length === 4,
        message: 'Each MCQ must contain exactly 4 options (A, B, C, D)',
      },
    },
    correctOptionIndex: { type: Number, required: true, min: 0, max: 3 },
    difficulty: { type: String, enum: ['medium'], default: 'medium' },
    source: { type: String, enum: ['ai_generated', 'manual'], default: 'ai_generated' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('McqQuestion', mcqQuestionSchema);