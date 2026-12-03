const mongoose = require('mongoose');

const proctoringLogSchema = new mongoose.Schema(
  {
    examAttemptId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ExamAttempt',
      required: true,
      index: true,
    },
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CandidateApplication',
      required: true,
      index: true,
    },
    eventType: {
      type: String,
      enum: [
        'fullscreen_exit',
        'tab_switch',
        'window_blur',
        'clipboard_or_shortcut',
        'context_menu',
        'devtools_attempt',
        'split_screen',
        'ai_extension_detected',
        'webcam_snapshot',
      ],
      required: true,
    },
    details: { type: String, default: '' },
    warningNumber: { type: Number, default: 0 },
    triggeredAutoSubmit: { type: Boolean, default: false },
    occurredAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ProctoringLog', proctoringLogSchema);