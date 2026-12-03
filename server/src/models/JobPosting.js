const mongoose = require('mongoose');

const jobPostingSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    department: { type: String, required: true, trim: true },
    experienceLevel: { type: String, required: true, trim: true },
    locationType: { type: String, required: true, trim: true, default: 'Remote / Hybrid' },
    coverImage: { type: String, default: '' },
    description: { type: String, required: true },
    requiredSkills: [{ type: String, trim: true }],
    eligibilityCriteria: { type: String, required: true },
    totalQuestions: { type: Number, default: 25 },
    durationMinutes: { type: Number, default: 45 },
    passingScore: { type: Number, required: true, default: 18 }, // e.g. 18/25 (~72%)
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('JobPosting', jobPostingSchema);