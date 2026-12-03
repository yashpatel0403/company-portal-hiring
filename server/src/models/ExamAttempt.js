const mongoose = require('mongoose');

const assignedQuestionSchema = new mongoose.Schema(
  {
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'McqQuestion',
      required: true,
    },
    questionText: { type: String, required: true },
    shuffledOptions: {
      type: [String],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length === 4,
        message: 'Each question must have 4 shuffled options',
      },
    },
    correctOptionIndex: { type: Number, required: true, min: 0, max: 3 },
    selectedOptionIndex: { type: Number, default: null, min: 0, max: 3 },
    isVisited: { type: Boolean, default: false },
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
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'JobPosting',
      required: true,
    },
    questions: {
      type: [assignedQuestionSchema],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length === 25,
        message: 'Exam attempt must contain exactly 25 questions',
      },
    },
    startedAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true }, // startedAt + 45 minutes
    submittedAt: { type: Date, default: null },
    score: { type: Number, default: 0 },
    totalQuestions: { type: Number, default: 25 },
    passed: { type: Boolean, default: false },
    autoSubmitted: { type: Boolean, default: false },
    warningCount: { type: Number, default: 0 },
    resultEmailSent: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['in_progress', 'submitted'],
      default: 'in_progress',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ExamAttempt', examAttemptSchema);