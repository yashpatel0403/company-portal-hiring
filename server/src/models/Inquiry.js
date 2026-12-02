const mongoose = require('mongoose');

const inquirySchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    company: { type: String, trim: true, default: '' },
    serviceInterest: { type: String, required: true, trim: true },
    budgetRange: { type: String, trim: true, default: '' },
    message: { type: String, required: true },
    status: {
      type: String,
      enum: ['new', 'contacted', 'proposal_sent', 'closed'],
      default: 'new',
    },
    adminNotes: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Inquiry', inquirySchema);