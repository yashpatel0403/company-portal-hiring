const mongoose = require('mongoose');

const mcqQuestionSchema = new mongoose.Schema(
  {
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'JobPosting',
      required: true,
      index: true,
    },
    questionText: {
      type: String,
      required: true,
      trim: true,
    },
    options: {
      type: [String],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length === 4,
        message: 'Each MCQ must have exactly 4 options.',
      },
    },
    correctOption: {
      type: String,
      enum: ['A', 'B', 'C', 'D'],
      required: true,
    },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      default: 'medium',
    },
    topic: {
      type: String,
      trim: true,
      default: 'General',
    },
    source: {
      type: String,
      enum: ['ai', 'manual'],
      default: 'ai',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('McqQuestion', mcqQuestionSchema);