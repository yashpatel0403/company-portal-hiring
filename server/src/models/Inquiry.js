const mongoose = require('mongoose');

const inquirySchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    company: { type: String, trim: true, default: '' },
    serviceInterest: { type: String, required: true, trim: true },
    estimatedBudget: { type: String, trim: true, default: '' },
    projectDetails: { type: String, required: true },
    status: {
      type: String,
      enum: ['new', 'in_progress', 'quoted', 'closed'],
      default: 'new',
    },
    adminNotes: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Inquiry', inquirySchema);