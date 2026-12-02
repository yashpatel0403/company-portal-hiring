const mongoose = require('mongoose');

const questionSnapshotSchema = new mongoose.Schema(
  {
    questionId: { type: mongoose.Schema.Types.ObjectId, ref: 'McqQuestion', required: true },
    questionText: { type: String, required: true },
    shuffledOptions: [{ type: String, required: true }],
    correctIndexInShuffled: { type: Number, required: true },
    selectedOptionIndex: { type: Number, default: null },
    visited: { type: Boolean, default: false },
  },
  { _id: false }
);

const examAttemptSchema = new mongoose.Schema(
  {
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CandidateApplication',
      required: true,
      unique: true,
    },
    jobId: { type: mongoose.Schema.Types.ObjectId, ref: 'JobPosting', required: true },
    questions: {
      type: [questionSnapshotSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length === 25,
        message: 'Exam attempt must contain exactly 25 questions',
      },
      required: true,
    },
    startedAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true }, // startedAt + 45 minutes
    submittedAt: { type: Date, default: null },
    score: { type: Number, default: 0 },
    totalQuestions: { type: Number, default: 25 },
    passed: { type: Boolean, default: false },
    autoSubmitted: { type: Boolean, default: false },
    resultEmailSent: { type: Boolean, default: false },
    status: { type: String, enum: ['in_progress', 'completed'], default: 'in_progress' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ExamAttempt', examAttemptSchema);