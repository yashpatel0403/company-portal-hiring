const mongoose = require('mongoose');

const candidateApplicationSchema = new mongoose.Schema(
  {
    jobId: { type: mongoose.Schema.Types.ObjectId, ref: 'JobPosting', required: true },
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    age: { type: Number, required: true, min: 16, max: 75 },
    qualification: { type: String, required: true, trim: true },
    experienceYears: { type: Number, default: 0, min: 0 },
    resumeUrl: { type: String, default: '' },
    otpCode: { type: String, default: '' },
    otpExpiresAt: { type: Date, default: null },
    isEmailVerified: { type: Boolean, default: false },
    slotId: { type: mongoose.Schema.Types.ObjectId, ref: 'InterviewSlot', default: null },
    rulesEmailSent: { type: Boolean, default: false },
    calendarInviteSent: { type: Boolean, default: false },
    status: {
      type: String,
      enum: [
        'pending_otp',
        'slot_pending',
        'scheduled',
        'in_exam',
        'shortlisted',
        'rejected',
      ],
      default: 'pending_otp',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('CandidateApplication', candidateApplicationSchema);