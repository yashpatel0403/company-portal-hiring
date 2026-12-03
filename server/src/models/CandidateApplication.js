const mongoose = require('mongoose');

const candidateApplicationSchema = new mongoose.Schema(
  {
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'JobPosting',
      required: true,
      index: true,
    },
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    phone: { type: String, required: true, trim: true },
    age: { type: Number, required: true, min: 16, max: 80 },
    gender: { type: String, trim: true, default: '' },
    currentCity: { type: String, required: true, trim: true },

    // Professional & resume details
    resumeUrl: { type: String, default: '' },
    portfolioUrl: { type: String, trim: true, default: '' },
    githubUrl: { type: String, trim: true, default: '' },
    linkedinUrl: { type: String, trim: true, default: '' },
    experienceYears: { type: Number, required: true, min: 0, default: 0 },
    currentCtc: { type: String, trim: true, default: '' },
    expectedCtc: { type: String, trim: true, default: '' },
    noticePeriod: { type: String, trim: true, default: '' },

    // Email OTP verification
    otpHash: { type: String, default: '' },
    otpExpiresAt: { type: Date, default: null },
    isEmailVerified: { type: Boolean, default: false },

    // Slot & email tracking
    slotId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'InterviewSlot',
      default: null,
    },
    confirmationEmailSent: { type: Boolean, default: false },
    calendarInviteSent: { type: Boolean, default: false },

    status: {
      type: String,
      enum: [
        'pending_otp',
        'slot_pending',
        'slot_booked',
        'in_assessment',
        'shortlisted',
        'rejected',
      ],
      default: 'pending_otp',
      index: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('CandidateApplication', candidateApplicationSchema);