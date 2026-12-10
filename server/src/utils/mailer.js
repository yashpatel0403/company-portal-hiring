const nodemailer = require('nodemailer');

function getTransporter() {
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;

    if (!user || !pass) {
        return null;
    }

    return nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: Number(process.env.SMTP_PORT) || 587,
        secure: Number(process.env.SMTP_PORT) === 465,
        auth: { user, pass },
    });
}

const sendInquiryNotification = async (inquiry) => {
    const user = process.env.SMTP_USER;
    const transporter = getTransporter();

    if (!transporter) {
        console.warn('SMTP_USER or SMTP_PASS missing in .env; skipping inquiry email.');
        return;
    }

    const recipient = process.env.ADMIN_NOTIFICATION_EMAIL || user;

    const info = await transporter.sendMail({
        from: `"NovaStack Portal" <${user}>`,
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
        <p><strong>Estimated Budget:</strong> ${inquiry.estimatedBudget || 'Not specified'}</p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 16px 0;" />
        <p><strong>Project Details:</strong></p>
        <p style="white-space: pre-line;">${inquiry.projectDetails}</p>
      </div>
    `,
    });

    console.log('Inquiry email sent:', info.messageId);
};

const sendAdminOtpEmail = async ({ adminEmail, adminName, otpCode }) => {
    const user = process.env.SMTP_USER;
    const transporter = getTransporter();

    if (!transporter) {
        console.warn('SMTP_USER or SMTP_PASS missing in .env; skipping admin OTP email.');
        return { sent: false, skipped: true };
    }

    const info = await transporter.sendMail({
        from: `"NovaStack Security" <${user}>`,
        to: adminEmail,
        subject: `Admin Login Verification Code: ${otpCode}`,
        text: `Hello ${adminName || 'Admin'}, your one-time login verification code is ${otpCode}. It expires in 10 minutes.`,
        html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #0f172a; max-width: 520px;">
        <h2 style="color: #2563eb; margin-bottom: 8px;">NovaStack Admin Login OTP</h2>
        <p>Hello <strong>${adminName || 'Admin'}</strong>,</p>
        <p>Enter this 6-digit verification code to complete your sign-in to the Admin Console:</p>
        <p style="font-size: 26px; font-weight: bold; letter-spacing: 6px; background: #f1f5f9; padding: 12px 18px; display: inline-block; border-radius: 8px; margin: 8px 0;">${otpCode}</p>
        <p style="font-size: 12px; color: #475569;">This code expires in 10 minutes. If you did not attempt to log in, please ignore this email.</p>
      </div>
    `,
    });

    return { sent: true, messageId: info.messageId };
};

const sendOtpEmail = async ({ candidateEmail, otpCode, jobTitle }) => {
    const user = process.env.SMTP_USER;
    const transporter = getTransporter();

    if (!transporter) {
        console.warn('SMTP_USER or SMTP_PASS missing in .env; skipping OTP email.');
        return { sent: false, skipped: true };
    }

    const info = await transporter.sendMail({
        from: `"NovaStack Hiring" <${user}>`,
        to: candidateEmail,
        subject: `Your Screening OTP Code: ${otpCode} (${jobTitle || 'Assessment'})`,
        text: `Your verification OTP code is ${otpCode}. It expires in 10 minutes.`,
        html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #0f172a;">
        <h2 style="color: #2563eb;">Email Verification Code</h2>
        <p>Use the 6-digit OTP below to verify your email for <strong>${jobTitle || 'the screening assessment'}</strong>:</p>
        <p style="font-size: 24px; font-weight: bold; letter-spacing: 4px; background: #f1f5f9; padding: 12px 16px; display: inline-block; border-radius: 8px;">${otpCode}</p>
        <p style="font-size: 12px; color: #475569;">This code expires in 10 minutes.</p>
      </div>
    `,
    });

    return { sent: true, messageId: info.messageId };
};

const sendScreeningConfirmationEmail = async ({
    candidateName,
    candidateEmail,
    candidatePhone,
    jobTitle,
    slotDate,
    slotLabel,
    durationMinutes = 45,
    totalQuestions = 25,
    passingScore = 18,
    assessmentUrl = 'http://localhost:5173/hiring',
    calendarBundle,
}) => {
    const user = process.env.SMTP_USER;
    const transporter = getTransporter();

    if (!transporter) {
        console.warn('SMTP_USER or SMTP_PASS missing in .env; skipping screening email.');
        return { sent: false, skipped: true };
    }

    const subject = `Screening Confirmed: ${jobTitle} (${slotDate} | ${slotLabel})`;

    const textBody = [
        `Hello ${candidateName},`,
        '',
        'Your interview slot and screening registration are confirmed.',
        '',
        'Application & Slot Details:',
        `- Candidate Name: ${candidateName}`,
        `- Email: ${candidateEmail}`,
        candidatePhone ? `- Phone: ${candidatePhone}` : null,
        `- Applied Role: ${jobTitle}`,
        `- Booked Date: ${slotDate}`,
        `- Booked Time Slot (1-Hour Window): ${slotLabel}`,
        `- Assessment Link: ${assessmentUrl}`,
        '',
        'Exam Guidelines & Proctoring Rules:',
        `1. Format & Cutoff: ${totalQuestions} medium-difficulty MCQs (${durationMinutes} minutes). Passing cutoff: ${passingScore}/${totalQuestions}.`,
        '2. Full-Screen Lock: The exam runs in full-screen mode; exiting full-screen triggers a warning.',
        '3. Tab Switch & Window Focus: Switching tabs, minimizing, or leaving the exam window is tracked. Max 2 warnings allowed; the 3rd violation auto-submits your test.',
        '4. Split-Screen & Shortcuts Blocked: Copy, paste, cut, right-click, text selection, and split-screen/resized windows are restricted.',
        '5. Timer: The countdown timer is server-synced and auto-submits when time expires.',
        '',
        'Calendar Links:',
        calendarBundle?.googleCalendarUrl ? `- Google Calendar: ${calendarBundle.googleCalendarUrl}` : null,
        calendarBundle?.outlookCalendarUrl ? `- Outlook Calendar: ${calendarBundle.outlookCalendarUrl}` : null,
        '(.ics calendar invite is attached to this email.)',
        '',
        'Best regards,',
        'NovaStack Hiring Team',
    ]
        .filter(Boolean)
        .join('\n');

    const htmlBody = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #0f172a; max-width: 640px;">
      <h2 style="color: #2563eb; margin-bottom: 6px;">Screening Slot &amp; Rules Confirmation</h2>
      <p>Hello <strong>${candidateName}</strong>, your interview slot has been booked and your assessment details are below.</p>

      <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 16px 0;" />

      <h3 style="margin-bottom: 8px;">Application &amp; Slot Details</h3>
      <ul style="padding-left: 20px;">
        <li><strong>Candidate:</strong> ${candidateName} (${candidateEmail})</li>
        ${candidatePhone ? `<li><strong>Phone:</strong> ${candidatePhone}</li>` : ''}
        <li><strong>Applied Role:</strong> ${jobTitle}</li>
        <li><strong>Booked Date:</strong> ${slotDate}</li>
        <li><strong>Booked 1-Hour Slot:</strong> ${slotLabel}</li>
        <li><strong>Assessment Portal:</strong> <a href="${assessmentUrl}">${assessmentUrl}</a></li>
      </ul>

      <h3 style="margin-bottom: 8px;">Exam Guidelines &amp; Proctoring Rules</h3>
      <ul style="padding-left: 20px;">
        <li><strong>Format &amp; Cutoff:</strong> ${totalQuestions} medium-difficulty MCQs in ${durationMinutes} minutes (Cutoff: ${passingScore}/${totalQuestions}).</li>
        <li><strong>Full-Screen Mode:</strong> Stay in full-screen throughout the exam; exiting full-screen logs a warning.</li>
        <li><strong>Anti-Cheating Rules:</strong> Tab switching, window blur, split-screen, copy/paste, and right-click are monitored/blocked. Up to <strong>2 warnings</strong> are allowed; the <strong>3rd violation auto-submits</strong> your test.</li>
      </ul>

      ${calendarBundle?.googleCalendarUrl || calendarBundle?.outlookCalendarUrl
            ? `<p style="margin-top: 16px;">
          ${calendarBundle.googleCalendarUrl ? `<a href="${calendarBundle.googleCalendarUrl}" style="color: #2563eb; font-weight: bold;">Add to Google Calendar</a>` : ''}
          ${calendarBundle.googleCalendarUrl && calendarBundle.outlookCalendarUrl ? '&nbsp;|&nbsp;' : ''}
          ${calendarBundle.outlookCalendarUrl ? `<a href="${calendarBundle.outlookCalendarUrl}" style="color: #2563eb; font-weight: bold;">Add to Outlook Calendar</a>` : ''}
        </p>`
            : ''
        }
      <p style="font-size: 12px; color: #475569;">An <code>.ics</code> calendar invite file is attached to this email.</p>
    </div>
  `;

    const info = await transporter.sendMail({
        from: `"NovaStack Hiring" <${user}>`,
        to: candidateEmail,
        subject,
        text: textBody,
        html: htmlBody,
        attachments: calendarBundle?.icsContent
            ? [
                {
                    filename: calendarBundle.icsFilename,
                    content: calendarBundle.icsContent,
                    contentType: 'text/calendar; charset=utf-8; method=REQUEST',
                },
            ]
            : [],
    });

    console.log('Screening confirmation email sent:', info.messageId);
    return { sent: true, messageId: info.messageId };
};

const sendScreeningResultEmail = async ({
    candidateName,
    candidateEmail,
    jobTitle,
    score = 0,
    totalQuestions = 25,
    passingScore = 18,
    passed = false,
    reviewItems = [],
}) => {
    const user = process.env.SMTP_USER;
    const transporter = getTransporter();

    if (!transporter) {
        return { sent: false, skipped: true };
    }

    const letters = ['A', 'B', 'C', 'D'];
    const summaryHtml = (reviewItems || [])
        .map((item, idx) => {
            const optsText = (item.options || [])
                .map((opt, i) => `${letters[i]}: ${opt}`)
                .join(' | ');
            return `
        <div style="margin-bottom: 12px; padding: 10px; border: 1px solid #e2e8f0; border-radius: 8px;">
          <p style="margin: 0 0 4px;"><strong>Q${idx + 1}. ${item.questionText}</strong> (${item.isCorrect ? 'Correct' : 'Incorrect'})</p>
          <p style="margin: 0 0 4px; font-size: 12px; color: #475569;">${optsText}</p>
          <p style="margin: 0; font-size: 12px;">Your Answer: <strong>${item.selectedOption || 'Not Answered'}</strong> | Correct Answer: <strong>${item.correctOption}</strong></p>
        </div>
      `;
        })
        .join('');

    const info = await transporter.sendMail({
        from: `"NovaStack Hiring" <${user}>`,
        to: candidateEmail,
        subject: `Screening Result: ${jobTitle} — ${score}/${totalQuestions}`,
        html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #0f172a; max-width: 680px;">
        <h2 style="color: #2563eb;">Screening Assessment Result</h2>
        <p>Hello <strong>${candidateName}</strong>,</p>
        <p>Status: <strong>${passed ? 'Shortlisted for Next Round' : 'Did Not Meet Cutoff'}</strong></p>
        <p>Score: <strong>${score} / ${totalQuestions}</strong> (Cutoff: <strong>${passingScore}</strong>)</p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 16px 0;" />
        <h3>Question &amp; Answer Summary</h3>
        ${summaryHtml || '<p>Summary unavailable.</p>'}
      </div>
    `,
    });

    return { sent: true, messageId: info.messageId };
};

module.exports = {
    sendInquiryNotification,
    sendAdminOtpEmail,
    sendOtpEmail,
    sendScreeningConfirmationEmail,
    sendScreeningResultEmail,
};