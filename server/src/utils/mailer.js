const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: false,
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
    },
});

const sendInquiryNotification = async (inquiry) => {
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
        console.warn('SMTP credentials missing; skipping inquiry email notification.');
        return;
    }

    const recipient = process.env.ADMIN_NOTIFICATION_EMAIL || 'patelyashd0407@gmail.com';

    await transporter.sendMail({
        from: `"NovaStack Portal" <${process.env.SMTP_USER}>`,
        to: recipient,
        replyTo: inquiry.email,
        subject: `New Quote Inquiry: ${inquiry.serviceInterest} — ${inquiry.fullName}`,
        html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #0f172a;">
        <h2 style="color: #2563eb;">New Client Project Inquiry</h2>
        <p><strong>Name:</strong> ${inquiry.fullName}</p>
        <p><strong>Email:</strong> ${inquiry.email}</p>
        <p><strong>Phone:</strong> ${inquiry.phone}</p>
        <p><strong>Company:</strong> ${inquiry.company || 'N/A'}</p>
        <p><strong>Service Interest:</strong> ${inquiry.serviceInterest}</p>
        <p><strong>Estimated Budget:</strong> ${inquiry.estimatedBudget || inquiry.budgetRange || 'Not specified'}</p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 16px 0;" />
        <p><strong>Project Details:</strong></p>
        <p style="white-space: pre-line;">${inquiry.projectDetails || inquiry.message}</p>
      </div>
    `,
    });
};

module.exports = { transporter, sendInquiryNotification };