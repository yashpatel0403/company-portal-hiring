const mongoose = require('mongoose');

const portfolioSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['Web App', 'Mobile App', 'AI & Automation', 'Cloud & DevOps'],
      required: true,
    },
    clientName: { type: String, trim: true },
    problemStatement: { type: String, required: true },
    solutionSummary: { type: String, required: true },
    techStack: [{ type: String, trim: true }],
    coverImage: { type: String, default: '' },
    liveUrl: { type: String, default: '' },
    featured: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Portfolio', portfolioSchema);