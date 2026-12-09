const mongoose = require('mongoose');

const jobPostingSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    department: { type: String, required: true, trim: true },
    experienceLevel: { type: String, required: true, trim: true },
    locationType: { type: String, required: true, trim: true, default: 'Remote / Hybrid' },
    description: { type: String, required: true },
    requiredSkills: [{ type: String, trim: true }],
    eligibilityCriteria: { type: String, required: true },
    totalQuestions: { type: Number, default: 25, min: 1 },
    durationMinutes: { type: Number, default: 45, min: 1 },
    passingScore: { type: Number, required: true, default: 18 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('JobPosting', jobPostingSchema);