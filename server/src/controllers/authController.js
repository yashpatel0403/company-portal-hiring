const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const User = require('../models/User');
const { sendAdminOtpEmail } = require('../utils/mailer');

const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_OTP_ATTEMPTS = 5;

// Map<email, { codeHash: string, expiresAt: number, attempts: number }>
const adminOtpStore = new Map();

const loginSchema = z.object({
  email: z.string().email('Valid email is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const verifyOtpSchema = z.object({
  email: z.string().email('Valid email is required'),
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'OTP must be a 6-digit code'),
});

const hashOtp = (code) => crypto.createHash('sha256').update(String(code)).digest('hex');

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

// POST /api/auth/login -> Step 1: Verify credentials & send 6-digit OTP
exports.login = async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      const err = new Error(parsed.error.issues[0]?.message || 'Invalid credentials format');
      err.statusCode = 400;
      return next(err);
    }

    const normalizedEmail = parsed.data.email.trim().toLowerCase();
    const { password } = parsed.data;

    const user = await User.findOne({ email: normalizedEmail }).select('+password');

    if (!user || !(await user.matchPassword(password))) {
      const err = new Error('Invalid email or password');
      err.statusCode = 401;
      return next(err);
    }

    if (user.role !== 'admin') {
      const err = new Error('Admin access required');
      err.statusCode = 403;
      return next(err);
    }

    const otpCode = String(crypto.randomInt(100000, 999999));
    adminOtpStore.set(normalizedEmail, {
      codeHash: hashOtp(otpCode),
      expiresAt: Date.now() + OTP_TTL_MS,
      attempts: 0,
    });

    const mailResult = await sendAdminOtpEmail({
      adminEmail: user.email,
      adminName: user.name,
      otpCode,
    });

    // If SMTP is not configured in local dev, log OTP to server console so testing isn't blocked
    if (mailResult?.skipped) {
      console.log(`[DEV ONLY] Admin Login OTP for ${user.email}: ${otpCode}`);
    }

    res.status(200).json({
      success: true,
      otpRequired: true,
      email: user.email,
      message: 'A 6-digit verification OTP has been sent to your admin email.',
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/verify-otp -> Step 2: Verify 6-digit OTP & return JWT
exports.verifyLoginOtp = async (req, res, next) => {
  try {
    const parsed = verifyOtpSchema.safeParse(req.body);
    if (!parsed.success) {
      const err = new Error(parsed.error.issues[0]?.message || 'Invalid OTP format');
      err.statusCode = 400;
      return next(err);
    }

    const normalizedEmail = parsed.data.email.trim().toLowerCase();
    const { otp } = parsed.data;

    const record = adminOtpStore.get(normalizedEmail);
    if (!record) {
      const err = new Error('No pending OTP found. Please sign in again.');
      err.statusCode = 400;
      return next(err);
    }

    if (Date.now() > record.expiresAt) {
      adminOtpStore.delete(normalizedEmail);
      const err = new Error('OTP has expired. Please request a new one.');
      err.statusCode = 400;
      return next(err);
    }

    if (record.attempts >= MAX_OTP_ATTEMPTS) {
      adminOtpStore.delete(normalizedEmail);
      const err = new Error('Too many invalid OTP attempts. Please sign in again.');
      err.statusCode = 429;
      return next(err);
    }

    if (hashOtp(otp) !== record.codeHash) {
      record.attempts += 1;
      adminOtpStore.set(normalizedEmail, record);
      const err = new Error('Invalid OTP code. Please try again.');
      err.statusCode = 401;
      return next(err);
    }

    adminOtpStore.delete(normalizedEmail);

    const user = await User.findOne({ email: normalizedEmail });
    if (!user || user.role !== 'admin') {
      const err = new Error('Admin account not found or unauthorized');
      err.statusCode = 403;
      return next(err);
    }

    const token = signToken(user._id);

    res.status(200).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/auth/me
exports.getMe = async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user,
  });
};