const mongoose = require('mongoose');

const attemptQuestionSchema = new mongoose.Schema(
    {
        questionText: { type: String, required: true, trim: true },
        options: {
            type: [String],
            required: true,
            validate: {
                validator: (arr) => Array.isArray(arr) && arr.length === 4,
                message: 'Each question must have 4 options.',
            },
        },
        correctOption: {
            type: String,
            enum: ['A', 'B', 'C', 'D'],
            required: true,
        },
        topic: { type: String, default: 'General', trim: true },
        difficulty: { type: String, default: 'medium' },
    },
    { _id: false }
);

const violationSchema = new mongoose.Schema(
    {
        type: {
            type: String,
            enum: ['tab_switch', 'window_blur', 'fullscreen_exit', 'split_screen', 'shortcut_blocked'],
            required: true,
        },
        message: { type: String, required: true, trim: true },
        timestamp: { type: Date, default: Date.now },
    },
    { _id: false }
);

const auditItemSchema = new mongoose.Schema(
    {
        questionIndex: { type: Number, required: true },
        questionText: { type: String, required: true },
        options: { type: [String], required: true },
        selectedOption: { type: String, enum: ['A', 'B', 'C', 'D', null], default: null },
        correctOption: { type: String, enum: ['A', 'B', 'C', 'D'], required: true },
        isCorrect: { type: Boolean, required: true },
        topic: { type: String, default: 'General' },
    },
    { _id: false }
);

const screeningAttemptSchema = new mongoose.Schema(
    {
        jobId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'JobPosting',
            required: true,
            index: true,
        },
        candidateName: { type: String, required: true, trim: true },
        candidateEmail: { type: String, required: true, trim: true, lowercase: true },
        candidatePhone: { type: String, default: '', trim: true },
        resumeUrl: { type: String, default: '', trim: true },
        isEmailVerified: { type: Boolean, default: false },
        bookedSlot: {
            date: { type: String, required: true, trim: true }, // YYYY-MM-DD
            slotLabel: { type: String, required: true, trim: true }, // e.g. "09:00 AM - 10:00 AM"
        },
        status: {
            type: String,
            enum: ['slot_booked', 'in_progress', 'submitted'],
            default: 'slot_booked',
        },
        submissionReason: {
            type: String,
            enum: ['manual', 'timer_expired', 'proctoring_limit', null],
            default: null,
        },
        startedAt: { type: Date, default: null },
        expiresAt: { type: Date, default: null },
        submittedAt: { type: Date, default: null },
        questions: {
            type: [attemptQuestionSchema],
            default: [],
        },
        answers: {
            type: Map,
            of: String,
            default: {},
        },
        reviewItems: {
            type: [auditItemSchema],
            default: [],
        },
        violations: {
            type: [violationSchema],
            default: [],
        },
        warningCount: { type: Number, default: 0 },
        score: { type: Number, default: 0 },
        totalQuestions: { type: Number, required: true },
        passingScore: { type: Number, required: true },
        passed: { type: Boolean, default: false },
        resultEmailSent: { type: Boolean, default: false },
    },
    { timestamps: true }
);

screeningAttemptSchema.index({ jobId: 1, 'bookedSlot.date': 1, 'bookedSlot.slotLabel': 1 });

module.exports = mongoose.model('ScreeningAttempt', screeningAttemptSchema);