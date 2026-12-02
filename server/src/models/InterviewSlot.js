const mongoose = require('mongoose');

const interviewSlotSchema = new mongoose.Schema(
  {
    jobId: { type: mongoose.Schema.Types.ObjectId, ref: 'JobPosting', required: true },
    slotDate: { type: String, required: true }, // YYYY-MM-DD
    startTime: { type: String, required: true }, // e.g. "09:00", "10:00" ... "16:00" (9 AM - 5 PM window)
    endTime: { type: String, required: true },   // e.g. "10:00", "11:00" ... "17:00"
    isBooked: { type: Boolean, default: false },
    bookedByApplicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CandidateApplication',
      default: null,
    },
  },
  { timestamps: true }
);

// Prevent duplicate 1-hour slots for the same job/date/startTime
interviewSlotSchema.index({ jobId: 1, slotDate: 1, startTime: 1 }, { unique: true });

module.exports = mongoose.model('InterviewSlot', interviewSlotSchema);