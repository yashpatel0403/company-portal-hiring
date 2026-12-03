const mongoose = require('mongoose');

const portfolioSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['Web Development', 'Mobile Apps', 'UI/UX Design', 'Cloud & DevOps', 'AI Solutions'],
      required: true,
    },
    clientName: { type: String, trim: true, default: '' },
    problemStatement: { type: String, required: true },
    solutionSummary: { type: String, required: true },
    techStack: [{ type: String, trim: true }],
    coverImage: { type: String, default: '' },
    liveUrl: { type: String, default: '' },
    isFeatured: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Portfolio', portfolioSchema);