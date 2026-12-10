const express = require('express');
const mongoose = require('mongoose');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const User = require('../models/User');
const JobPosting = require('../models/JobPosting');
const McqQuestion = require('../models/McqQuestion');
const ScreeningAttempt = require('../models/ScreeningAttempt');
const { buildCalendarBundle } = require('../utils/calendarInvite');
const {
    sendOtpEmail,
    sendScreeningConfirmationEmail,
    sendScreeningResultEmail,
} = require('../utils/mailer');

const router = express.Router();
const GEMINI_MODEL = process.env.GEMINI_MCQ_MODEL || 'gemini-3.5-flash-lite';
const OPTION_LETTERS = ['A', 'B', 'C', 'D'];
const MAX_WARNINGS_BEFORE_AUTOSUBMIT = 2;

const HOURLY_SLOTS_9_TO_5 = [
    '09:00 AM - 10:00 AM',
    '10:00 AM - 11:00 AM',
    '11:00 AM - 12:00 PM',
    '12:00 PM - 01:00 PM',
    '01:00 PM - 02:00 PM',
    '02:00 PM - 03:00 PM',
    '03:00 PM - 04:00 PM',
    '04:00 PM - 05:00 PM',
];

function parseSlotWindow(dateStr, slotLabel) {
    if (!dateStr || !slotLabel || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        return null;
    }
    const parts = slotLabel.split(' - ');
    if (parts.length !== 2) return null;

    const toDateWith12h = (time12h) => {
        const match = time12h.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
        if (!match) return null;
        let hours = Number(match[1]);
        const minutes = Number(match[2]);
        const meridian = match[3].toUpperCase();
        if (meridian === 'PM' && hours !== 12) hours += 12;
        if (meridian === 'AM' && hours === 12) hours = 0;

        const [y, m, d] = dateStr.split('-').map(Number);
        return new Date(y, m - 1, d, hours, minutes, 0, 0);
    };

    const start = toDateWith12h(parts[0]);
    const end = toDateWith12h(parts[1]);
    if (!start || !end) return null;
    return { start, end };
}

function checkBookedSlotWindow(dateStr, slotLabel, nowMs = Date.now()) {
    if (process.env.ALLOW_EXAM_OUTSIDE_SLOT_WINDOW === 'true') {
        return { allowed: true };
    }
    const win = parseSlotWindow(dateStr, slotLabel);
    if (!win) {
        return { allowed: false, message: 'Invalid booked slot date or time.' };
    }
    if (nowMs < win.start.getTime()) {
        return {
            allowed: false,
            message: `Your booked slot (${slotLabel} on ${dateStr}) has not started yet. You can only take the exam during your booked slot time.`,
        };
    }
    if (nowMs > win.end.getTime()) {
        return {
            allowed: false,
            message: `Your booked slot window (${slotLabel} on ${dateStr}) has already ended. Please book a new slot to take the exam.`,
        };
    }
    return { allowed: true };
}

function signCandidateToken(userId) {
    return jwt.sign(
        { id: userId, role: 'candidate' },
        process.env.JWT_SECRET || 'novastack_dev_secret',
        { expiresIn: '2d' }
    );
}

// Ensure resume upload directory exists
const resumeUploadDir = path.join(__dirname, '..', '..', 'uploads', 'resumes');
fs.mkdirSync(resumeUploadDir, { recursive: true });

const resumeStorage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, resumeUploadDir),
    filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname || '').toLowerCase() || '.pdf';
        const safeBase = path
            .basename(file.originalname || 'resume', ext)
            .replace(/[^a-zA-Z0-9_-]/g, '_')
            .slice(0, 40);
        cb(null, `${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${safeBase}${ext}`);
    },
});

const resumeUpload = multer({
    storage: resumeStorage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
    fileFilter: (_req, file, cb) => {
        const allowedMimes = [
            'application/pdf',
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        ];
        const ext = path.extname(file.originalname || '').toLowerCase();
        const allowedExts = ['.pdf', '.doc', '.docx'];
        if (allowedMimes.includes(file.mimetype) || allowedExts.includes(ext)) {
            cb(null, true);
        } else {
            cb(new Error('Only PDF, DOC, or DOCX resume files are allowed.'));
        }
    },
});

// In-memory OTP store: email -> { codeHash, expiresAt, verified }
const otpStore = new Map();

function hashOtp(email, code) {
    return crypto
        .createHash('sha256')
        .update(`${String(email).toLowerCase().trim()}:${String(code).trim()}`)
        .digest('hex');
}

function isEmailVerifiedInStore(email) {
    const normalized = String(email || '').trim().toLowerCase();
    const record = otpStore.get(normalized);
    if (!record) return false;
    if (Date.now() > record.expiresAt) return false;
    return Boolean(record.verified);
}

let keyCursor = 0;

function getOrderedApiKeys() {
    const rawList = [
        process.env.GEMINI_API_KEYS || '',
        process.env.GEMINI_API_KEY || '',
    ]
        .join(',')
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean);

    const uniqueKeys = [...new Set(rawList)];
    if (uniqueKeys.length === 0) return [];

    const start = keyCursor % uniqueKeys.length;
    keyCursor = (keyCursor + 1) % uniqueKeys.length;
    return [...uniqueKeys.slice(start), ...uniqueKeys.slice(0, start)];
}

function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableOrEmptyError(err) {
    const msg = String(err?.message || '').toLowerCase();
    return (
        msg.includes('empty response') ||
        msg.includes('high demand') ||
        msg.includes('overloaded') ||
        msg.includes('unavailable') ||
        msg.includes('quota') ||
        msg.includes('503') ||
        msg.includes('429') ||
        msg.includes('resource_exhausted')
    );
}

function normalizeQuestionKey(text) {
    return String(text || '')
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

function shuffleArray(list) {
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

function shuffleQuestionOptions(question) {
    const indexed = question.options.map((text, idx) => ({
        text,
        isCorrect: OPTION_LETTERS[idx] === question.correctOption,
    }));
    const shuffled = shuffleArray(indexed);
    const correctIdx = shuffled.findIndex((item) => item.isCorrect);

    return {
        questionText: question.questionText,
        options: shuffled.map((item) => item.text),
        correctOption: OPTION_LETTERS[correctIdx >= 0 ? correctIdx : 0],
        topic: question.topic || 'General',
        difficulty: question.difficulty || 'medium',
    };
}

function extractInteractionText(payload) {
    if (typeof payload?.output_text === 'string' && payload.output_text.trim()) {
        return payload.output_text.trim();
    }

    const outputs = Array.isArray(payload?.outputs) ? payload.outputs : [];
    const collected = [];

    for (const item of outputs) {
        if (typeof item?.text === 'string' && item.text.trim()) {
            collected.push(item.text.trim());
        }
        if (Array.isArray(item?.content)) {
            for (const part of item.content) {
                if (typeof part?.text === 'string' && part.text.trim()) {
                    collected.push(part.text.trim());
                }
            }
        }
    }

    return collected.join('\n').trim();
}

function cleanJsonText(rawText) {
    return String(rawText || '')
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();
}

async function callGeminiBatch(apiKey, job, batchCount, seedTag, avoidTexts = []) {
    const skills = Array.isArray(job.requiredSkills)
        ? job.requiredSkills.join(', ')
        : job.requiredSkills || '';

    const avoidBlock =
        avoidTexts.length > 0
            ? `\nDo NOT repeat or paraphrase any of these already-generated questions:\n- ${avoidTexts
                .slice(-30)
                .join('\n- ')}`
            : '';

    const prompt = `
Generate exactly ${batchCount} distinct, medium-difficulty Multiple-Choice Questions (MCQs) for a technical screening assessment.
Session seed: ${seedTag}

Role details:
- Role Title: ${job.title}
- Department: ${job.department || 'Engineering'}
- Experience Level: ${job.experienceLevel || '1-3 Years'}
- Required Skills / Tech Stack: ${skills || 'General Software Engineering'}
- Role Description: ${job.description || ''}

Strict rules:
1. Every question must be tailored specifically to "${job.title}" and its skills (${skills || job.department || 'Engineering'}).
2. Keep each "questionText" short, direct, and concise (ideally 10-18 words, single clear sentence).
3. Keep each option in "options" very short and crisp (ideally 2-6 words per option, no filler or long clauses).
4. Never repeat the same question stem or create numbered duplicates.
5. Provide exactly 4 distinct answer choices in "options" (do NOT prefix option strings with "A)", "B)", etc.).
6. Set "correctOption" to one of "A", "B", "C", or "D" matching the 1st, 2nd, 3rd, or 4th item in "options".
7. Include a short 1-3 word "topic" tag.
${avoidBlock}
`;

    const response = await fetch(
        'https://generativelanguage.googleapis.com/v1beta/interactions',
        {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-goog-api-key': apiKey,
            },
            body: JSON.stringify({
                model: GEMINI_MODEL,
                input: prompt,
                store: false,
                response_modalities: ['text'],
                response_format: {
                    type: 'text',
                    mime_type: 'application/json',
                    schema: {
                        type: 'OBJECT',
                        properties: {
                            questions: {
                                type: 'ARRAY',
                                items: {
                                    type: 'OBJECT',
                                    properties: {
                                        questionText: { type: 'STRING' },
                                        options: {
                                            type: 'ARRAY',
                                            items: { type: 'STRING' },
                                        },
                                        correctOption: {
                                            type: 'STRING',
                                            enum: ['A', 'B', 'C', 'D'],
                                        },
                                        topic: { type: 'STRING' },
                                    },
                                    required: ['questionText', 'options', 'correctOption'],
                                },
                            },
                        },
                        required: ['questions'],
                    },
                },
            }),
        }
    );

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(
            data.error?.message || `Gemini Interactions API error (${response.status})`
        );
    }

    const rawText = extractInteractionText(data);
    if (!rawText) {
        throw new Error('Gemini Interactions API returned an empty response.');
    }

    const parsed = JSON.parse(cleanJsonText(rawText));
    const list = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.questions)
            ? parsed.questions
            : [];

    return list
        .filter(
            (q) =>
                q &&
                q.questionText &&
                Array.isArray(q.options) &&
                q.options.length === 4 &&
                OPTION_LETTERS.includes(q.correctOption)
        )
        .map((q) =>
            shuffleQuestionOptions({
                questionText: String(q.questionText).trim(),
                options: q.options.map((opt) => String(opt).trim()),
                correctOption: q.correctOption,
                topic: String(q.topic || job.department || 'General').trim(),
                difficulty: 'medium',
            })
        );
}

function buildRoleQuestionBank(job, count = 25) {
    const skills = Array.isArray(job.requiredSkills) ? job.requiredSkills : [];
    const primary = skills[0] || job.title;
    const secondary = skills[1] || job.department || 'Core Systems';

    const templates = [
        {
            q: `Why separate business logic from route or UI code in ${primary}?`,
            opts: ['Easier testing and maintenance', 'Faster DNS lookup', 'Skips error checks', 'Removes database needs'],
            topic: primary,
        },
        {
            q: `Why validate request data on the server in ${primary} apps?`,
            opts: ['Clients can bypass UI checks', 'Browsers lack string types', 'Replaces DB indexes', 'Fixes CSS layout'],
            topic: 'API Safety',
        },
        {
            q: `How do you prevent race conditions during concurrent updates?`,
            opts: ['Atomic writes or locks', 'Local UI variables', 'Infinite retries', 'Skipping validation'],
            topic: 'Concurrency',
        },
        {
            q: `Where should API keys and secrets be stored in production?`,
            opts: ['Environment variables', 'Frontend source files', 'URL query params', 'Public log files'],
            topic: 'Security',
        },
        {
            q: `What is the main cost of adding a database index?`,
            opts: ['Slower writes and extra storage', 'Slower reads always', 'Disables transactions', 'Deletes old rows'],
            topic: 'Databases',
        },
        {
            q: `What is safest when an external API returns 429 or 503?`,
            opts: ['Bounded retry with backoff', 'Tight infinite loop', 'Silent error drop', 'Server restart'],
            topic: 'Resilience',
        },
        {
            q: `Why keep staging separate from production environments?`,
            opts: ['Isolate tests from live users', 'Slow down builds', 'Expose admin routes', 'Drop backups'],
            topic: 'Deployment',
        },
        {
            q: `What helps most when debugging a sudden latency spike in ${primary}?`,
            opts: ['Metrics, logs, and query traces', 'Deleting log files', 'Disabling auth', 'More duplicate calls'],
            topic: 'Performance',
        },
        {
            q: `Which HTTP status range indicates invalid or unauthorized client requests?`,
            opts: ['4xx client errors', '2xx success codes', '1xx info codes', '301 redirects only'],
            topic: 'HTTP Status',
        },
        {
            q: `Why write tests before refactoring core ${primary} logic?`,
            opts: ['Catch regressions early', 'Skip code reviews', 'Lower RAM usage', 'Minify bundle'],
            topic: 'Testing',
        },
        {
            q: `What does an idempotent API endpoint guarantee on retry?`,
            opts: ['Same state, no duplicates', 'Faster TLS handshake', 'Binary payload', 'No auth required'],
            topic: 'API Design',
        },
        {
            q: `What improves long-term code quality in ${primary} and ${secondary}?`,
            opts: ['Clear modules and naming', 'Copy-paste across files', 'Huge monolithic functions', 'Ignoring warnings'],
            topic: 'Maintainability',
        },
        {
            q: `How should list endpoints handle large datasets?`,
            opts: ['Paginate with page and limit', 'Dump all rows at once', 'Block unfiltered calls', 'Randomize order'],
            topic: 'Pagination',
        },
        {
            q: `Why use centralized error handling middleware?`,
            opts: ['Clean responses, safe logs', 'Fixes syntax typos', 'Replaces unit tests', 'Speeds up SQL'],
            topic: 'Error Handling',
        },
        {
            q: `What bug comes from out-of-order async updates in ${primary}?`,
            opts: ['Stale UI or state', 'Broken flex gap', 'Expired SSL cert', 'Missing DNS record'],
            topic: 'Async State',
        },
        {
            q: `What should file upload endpoints validate first?`,
            opts: ['File type and max size', 'Browser theme mode', 'Screen resolution', 'Cookie expiry'],
            topic: 'File Safety',
        },
        {
            q: `What is the benefit of structured JSON logging?`,
            opts: ['Easy search and filtering', 'Zero disk writes', 'Auto schema migration', 'Client password hash'],
            topic: 'Logging',
        },
        {
            q: `What defines loose coupling in ${secondary} architecture?`,
            opts: ['Clear interfaces, low coupling', 'Shared internal state', 'Single giant file', 'No data relations'],
            topic: 'Architecture',
        },
        {
            q: `How do you prevent double-submit duplicates on forms?`,
            opts: ['Disable button and check server', 'Show two toasts', 'Reload on keystroke', 'Ignore silently'],
            topic: 'Data Integrity',
        },
        {
            q: `What is the purpose of role-based access control (RBAC)?`,
            opts: ['Restrict actions by role', 'Compress CSS files', 'Hash passwords', 'Cache images'],
            topic: 'RBAC',
        },
        {
            q: `Why check edge cases like empty arrays or null values?`,
            opts: ['Prevent crashes and off-by-one bugs', 'Boost CPU frequency', 'Replace DB backups', 'Skip QA checks'],
            topic: 'Edge Cases',
        },
        {
            q: `How does caching read-heavy data help backend APIs?`,
            opts: ['Fewer DB hits, lower latency', 'Zero stale data ever', 'Skips auth checks', 'Adds more threads'],
            topic: 'Caching',
        },
        {
            q: `What should a code review in ${primary} focus on most?`,
            opts: ['Correctness, edge cases, clarity', 'Raw line count', 'Style trivia only', 'Blind approval'],
            topic: 'Code Review',
        },
        {
            q: `How should missing required environment config be handled?`,
            opts: ['Fail fast with clear defaults', 'Crash only at runtime click', 'Store in cookies', 'Hardcode inline'],
            topic: 'Config',
        },
        {
            q: `Why outline data flow and edge cases before coding?`,
            opts: ['Fewer bugs and rework', 'Skip automated tests', 'Avoid version control', 'Force one function'],
            topic: 'Problem Solving',
        },
    ];

    return templates.slice(0, count).map((item) =>
        shuffleQuestionOptions({
            questionText: item.q,
            options: item.opts,
            correctOption: 'A',
            topic: item.topic,
            difficulty: 'medium',
        })
    );
}

async function generateUniqueCandidateQuestions(job, targetCount = 25, seedTag = '') {
    const apiKeys = getOrderedApiKeys();
    const seenKeys = new Set();
    const uniqueQuestions = [];

    const addUnique = (candidates) => {
        for (const q of candidates) {
            if (uniqueQuestions.length >= targetCount) break;
            const norm = normalizeQuestionKey(q.questionText);
            if (!norm || seenKeys.has(norm)) continue;
            seenKeys.add(norm);
            uniqueQuestions.push(q);
        }
    };

    if (apiKeys.length > 0) {
        const batchSize = 5;
        const totalBatches = Math.ceil(targetCount / batchSize);

        for (let b = 0; b < totalBatches && uniqueQuestions.length < targetCount; b += 1) {
            const needed = Math.min(batchSize, targetCount - uniqueQuestions.length);
            let batchSucceeded = false;

            for (let k = 0; k < apiKeys.length && !batchSucceeded; k += 1) {
                const key = apiKeys[k];
                for (let attempt = 1; attempt <= 2; attempt += 1) {
                    try {
                        const generated = await callGeminiBatch(
                            key,
                            job,
                            needed,
                            `${seedTag}-b${b + 1}-k${k + 1}-a${attempt}`,
                            uniqueQuestions.map((item) => item.questionText)
                        );
                        if (generated.length > 0) {
                            addUnique(generated);
                            batchSucceeded = true;
                            break;
                        }
                    } catch (err) {
                        if (!isRetryableOrEmptyError(err)) {
                            break;
                        }
                        if (attempt < 2) {
                            await sleep(400 * attempt);
                        }
                    }
                }
            }
        }
    }

    if (uniqueQuestions.length < targetCount) {
        const bankDocs = await McqQuestion.find({ jobId: job._id }).lean();
        if (bankDocs.length > 0) {
            addUnique(shuffleArray(bankDocs).map((doc) => shuffleQuestionOptions(doc)));
        }
    }

    if (uniqueQuestions.length < targetCount) {
        addUnique(buildRoleQuestionBank(job, targetCount));
    }

    return uniqueQuestions.slice(0, targetCount);
}

// POST /api/screening/candidate/register
router.post('/candidate/register', async (req, res, next) => {
    try {
        const name = String(req.body?.name || '').trim();
        const email = String(req.body?.email || '').trim().toLowerCase();
        const password = String(req.body?.password || '');

        if (!name || !email || password.length < 6) {
            return res.status(400).json({
                success: false,
                message: 'Name, valid email, and password (at least 6 characters) are required.',
            });
        }

        const existing = await User.findOne({ email });
        if (existing) {
            return res.status(409).json({
                success: false,
                message: 'An account with this email already exists. Please sign in.',
            });
        }

        const user = await User.create({
            name,
            email,
            password,
            role: 'candidate',
        });

        const token = signCandidateToken(user._id);
        return res.status(201).json({
            success: true,
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
            },
        });
    } catch (err) {
        next(err);
    }
});

// POST /api/screening/candidate/login
router.post('/candidate/login', async (req, res, next) => {
    try {
        const email = String(req.body?.email || '').trim().toLowerCase();
        const password = String(req.body?.password || '');

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Email and password are required.',
            });
        }

        const user = await User.findOne({ email }).select('+password');
        if (!user || !(await user.matchPassword(password))) {
            return res.status(401).json({
                success: false,
                message: 'Invalid candidate email or password.',
            });
        }

        const token = signCandidateToken(user._id);
        return res.json({
            success: true,
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
            },
        });
    } catch (err) {
        next(err);
    }
});

// POST /api/screening/send-otp
router.post('/send-otp', async (req, res, next) => {
    try {
        const email = String(req.body?.email || '').trim().toLowerCase();
        const jobTitle = String(req.body?.jobTitle || '').trim();

        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return res.status(400).json({
                success: false,
                message: 'Please enter a valid email address first.',
            });
        }

        const otpCode = String(crypto.randomInt(100000, 999999));
        const expiresAt = Date.now() + 10 * 60 * 1000;

        otpStore.set(email, {
            codeHash: hashOtp(email, otpCode),
            expiresAt,
            verified: false,
        });

        const mailRes = await sendOtpEmail({
            candidateEmail: email,
            otpCode,
            jobTitle,
        });

        const isDevFallback = Boolean(mailRes?.skipped);

        return res.json({
            success: true,
            message: isDevFallback
                ? `SMTP not configured—use dev OTP ${otpCode} to verify.`
                : `6-digit OTP sent to ${email}.`,
            ...(isDevFallback ? { devOtp: otpCode } : {}),
        });
    } catch (err) {
        next(err);
    }
});

// POST /api/screening/verify-otp
router.post('/verify-otp', async (req, res, next) => {
    try {
        const email = String(req.body?.email || '').trim().toLowerCase();
        const otp = String(req.body?.otp || '').trim();

        if (!email || !otp) {
            return res.status(400).json({
                success: false,
                message: 'Email and 6-digit OTP are required.',
            });
        }

        const record = otpStore.get(email);
        if (!record || Date.now() > record.expiresAt) {
            return res.status(400).json({
                success: false,
                message: 'OTP has expired or was not sent. Please request a new OTP.',
            });
        }

        if (hashOtp(email, otp) !== record.codeHash) {
            return res.status(400).json({
                success: false,
                message: 'Invalid OTP code. Please try again.',
            });
        }

        record.verified = true;
        otpStore.set(email, record);

        return res.json({
            success: true,
            verified: true,
            message: 'Email verified successfully.',
        });
    } catch (err) {
        next(err);
    }
});

// GET /api/screening/slots?jobId=...&date=YYYY-MM-DD
router.get('/slots', async (req, res, next) => {
    try {
        const jobId = String(req.query?.jobId || '').trim();
        const date = String(req.query?.date || '').trim();

        if (!mongoose.Types.ObjectId.isValid(jobId) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            return res.status(400).json({
                success: false,
                message: 'Valid jobId and date (YYYY-MM-DD) are required.',
            });
        }

        const existingAttempts = await ScreeningAttempt.find({
            jobId,
            'bookedSlot.date': date,
        }).select('bookedSlot.slotLabel');

        const bookedSet = new Set(
            existingAttempts.map((a) => a.bookedSlot?.slotLabel).filter(Boolean)
        );

        const slots = HOURLY_SLOTS_9_TO_5.map((slotLabel) => ({
            slotLabel,
            booked: bookedSet.has(slotLabel),
        }));

        return res.json({ success: true, date, slots });
    } catch (err) {
        next(err);
    }
});

// POST /api/screening/book-slot - Book a slot & send confirmation/calendar invite
router.post('/book-slot', resumeUpload.single('resume'), async (req, res, next) => {
    try {
        const jobId = String(req.body?.jobId || '').trim();
        const candidateName = String(req.body?.candidateName || '').trim();
        const candidateEmail = String(req.body?.candidateEmail || '')
            .trim()
            .toLowerCase();
        const candidatePhone = String(req.body?.candidatePhone || '').trim();
        const slotDate = String(req.body?.slotDate || '').trim();
        const slotLabel = String(req.body?.slotLabel || '').trim();

        if (!mongoose.Types.ObjectId.isValid(jobId)) {
            return res.status(400).json({ success: false, message: 'Invalid job ID.' });
        }
        if (!candidateName || !candidateEmail) {
            return res.status(400).json({
                success: false,
                message: 'Please enter your full name and email.',
            });
        }
        if (!isEmailVerifiedInStore(candidateEmail)) {
            return res.status(400).json({
                success: false,
                message: 'Please verify your email address with OTP before booking a slot.',
            });
        }
        if (!/^\d{4}-\d{2}-\d{2}$/.test(slotDate) || !HOURLY_SLOTS_9_TO_5.includes(slotLabel)) {
            return res.status(400).json({
                success: false,
                message: 'Please select a valid 1-hour interview slot between 9:00 AM and 5:00 PM.',
            });
        }

        const job = await JobPosting.findOne({ _id: jobId, isActive: true });
        if (!job) {
            return res.status(404).json({
                success: false,
                message: 'This job posting is not active or does not exist.',
            });
        }

        const alreadyBooked = await ScreeningAttempt.findOne({
            jobId: job._id,
            'bookedSlot.date': slotDate,
            'bookedSlot.slotLabel': slotLabel,
        });
        if (alreadyBooked) {
            return res.status(409).json({
                success: false,
                message: `Slot "${slotLabel}" on ${slotDate} is already booked by another candidate.`,
            });
        }

        const resumeUrl = req.file ? `/uploads/resumes/${req.file.filename}` : '';
        const totalQuestions = Number(job.totalQuestions) || 25;
        const durationMinutes = Number(job.durationMinutes) || 45;
        const passingScore = Number(job.passingScore) || 18;

        const bookingDoc = await ScreeningAttempt.create({
            jobId: job._id,
            candidateName,
            candidateEmail,
            candidatePhone,
            resumeUrl,
            isEmailVerified: true,
            bookedSlot: { date: slotDate, slotLabel },
            status: 'slot_booked',
            questions: [],
            answers: {},
            totalQuestions,
            passingScore,
        });

        const originHeader = req.get('origin');
        const assessmentUrl = originHeader
            ? `${originHeader}/hiring`
            : process.env.CLIENT_URL
                ? `${process.env.CLIENT_URL}/hiring`
                : 'http://localhost:5173/hiring';

        const calendarBundle = buildCalendarBundle({
            attemptId: bookingDoc._id,
            candidateName: bookingDoc.candidateName,
            candidateEmail: bookingDoc.candidateEmail,
            jobTitle: job.title,
            slotDate,
            slotLabel,
            durationMinutes,
            totalQuestions,
            passingScore,
            assessmentUrl,
        });

        try {
            await sendScreeningConfirmationEmail({
                candidateName: bookingDoc.candidateName,
                candidateEmail: bookingDoc.candidateEmail,
                candidatePhone: bookingDoc.candidatePhone,
                jobTitle: job.title,
                slotDate,
                slotLabel,
                durationMinutes,
                totalQuestions,
                passingScore,
                assessmentUrl,
                calendarBundle,
            });
        } catch (mailErr) {
            console.error('Failed to send screening confirmation email:', mailErr.message);
        }

        return res.status(201).json({
            success: true,
            message: 'Interview slot booked successfully.',
            data: {
                attemptId: bookingDoc._id,
                jobId: job._id,
                jobTitle: job.title,
                candidateName: bookingDoc.candidateName,
                candidateEmail: bookingDoc.candidateEmail,
                candidatePhone: bookingDoc.candidatePhone,
                resumeUrl: bookingDoc.resumeUrl,
                slotDate,
                slotLabel,
            },
        });
    } catch (err) {
        next(err);
    }
});

// POST /api/screening/start - Enforces booked slot window & generates MCQ session
router.post('/start', resumeUpload.single('resume'), async (req, res, next) => {
    try {
        const attemptIdParam = String(req.body?.attemptId || '').trim();
        const jobId = String(req.body?.jobId || '').trim();
        const candidateName = String(req.body?.candidateName || '').trim();
        const candidateEmail = String(req.body?.candidateEmail || '')
            .trim()
            .toLowerCase();
        const candidatePhone = String(req.body?.candidatePhone || '').trim();
        const slotDate = String(req.body?.slotDate || '').trim();
        const slotLabel = String(req.body?.slotLabel || '').trim();

        if (!mongoose.Types.ObjectId.isValid(jobId)) {
            return res.status(400).json({ success: false, message: 'Invalid job ID.' });
        }
        if (!candidateName || !candidateEmail) {
            return res.status(400).json({
                success: false,
                message: 'Please enter your full name and email to start the screening.',
            });
        }
        if (!/^\d{4}-\d{2}-\d{2}$/.test(slotDate) || !HOURLY_SLOTS_9_TO_5.includes(slotLabel)) {
            return res.status(400).json({
                success: false,
                message: 'Please select a valid 1-hour interview slot between 9:00 AM and 5:00 PM.',
            });
        }

        const windowCheck = checkBookedSlotWindow(slotDate, slotLabel);
        if (!windowCheck.allowed) {
            return res.status(403).json({
                success: false,
                message: windowCheck.message,
            });
        }

        const job = await JobPosting.findOne({ _id: jobId, isActive: true });
        if (!job) {
            return res.status(404).json({
                success: false,
                message: 'This job posting is not active or does not exist.',
            });
        }

        const resumeUrl = req.file
            ? `/uploads/resumes/${req.file.filename}`
            : String(req.body?.resumeUrl || '').trim();
        const totalQuestions = Number(job.totalQuestions) || 25;
        const durationMinutes = Number(job.durationMinutes) || 45;
        const passingScore = Number(job.passingScore) || 18;
        const seedTag = crypto.randomBytes(6).toString('hex');

        const generatedQuestions = await generateUniqueCandidateQuestions(
            job,
            totalQuestions,
            seedTag
        );

        const now = new Date();
        const expiresAt = new Date(now.getTime() + durationMinutes * 60 * 1000);

        let attempt = null;
        if (attemptIdParam && mongoose.Types.ObjectId.isValid(attemptIdParam)) {
            attempt = await ScreeningAttempt.findById(attemptIdParam);
        }

        if (attempt) {
            if (attempt.status === 'submitted') {
                return res.status(400).json({
                    success: false,
                    message: 'This assessment has already been submitted.',
                });
            }
            attempt.candidateName = candidateName;
            attempt.candidateEmail = candidateEmail;
            attempt.candidatePhone = candidatePhone || attempt.candidatePhone;
            if (resumeUrl) attempt.resumeUrl = resumeUrl;
            attempt.isEmailVerified = true;
            attempt.bookedSlot = { date: slotDate, slotLabel };
            attempt.status = 'in_progress';
            attempt.startedAt = now;
            attempt.expiresAt = expiresAt;
            attempt.questions = generatedQuestions;
            attempt.answers = {};
            attempt.totalQuestions = generatedQuestions.length;
            attempt.passingScore = passingScore;
            await attempt.save();
        } else {
            const alreadyBooked = await ScreeningAttempt.findOne({
                jobId: job._id,
                'bookedSlot.date': slotDate,
                'bookedSlot.slotLabel': slotLabel,
            });
            if (alreadyBooked) {
                return res.status(409).json({
                    success: false,
                    message: `Slot "${slotLabel}" on ${slotDate} is already booked by another candidate.`,
                });
            }

            attempt = await ScreeningAttempt.create({
                jobId: job._id,
                candidateName,
                candidateEmail,
                candidatePhone,
                resumeUrl,
                isEmailVerified: true,
                bookedSlot: { date: slotDate, slotLabel },
                status: 'in_progress',
                startedAt: now,
                expiresAt,
                questions: generatedQuestions,
                answers: {},
                totalQuestions: generatedQuestions.length,
                passingScore,
            });
        }

        const originHeader = req.get('origin');
        const assessmentUrl = originHeader
            ? `${originHeader}/hiring`
            : process.env.CLIENT_URL
                ? `${process.env.CLIENT_URL}/hiring`
                : 'http://localhost:5173/hiring';

        const calendarBundle = buildCalendarBundle({
            attemptId: attempt._id,
            candidateName: attempt.candidateName,
            candidateEmail: attempt.candidateEmail,
            jobTitle: job.title,
            slotDate,
            slotLabel,
            durationMinutes,
            totalQuestions: attempt.totalQuestions,
            passingScore: attempt.passingScore,
            assessmentUrl,
        });

        const safeQuestions = attempt.questions.map((q, idx) => ({
            index: idx,
            questionText: q.questionText,
            options: q.options,
            topic: q.topic,
            difficulty: q.difficulty,
        }));

        return res.status(201).json({
            success: true,
            data: {
                attemptId: attempt._id,
                jobTitle: job.title,
                department: job.department,
                candidateName: attempt.candidateName,
                candidateEmail: attempt.candidateEmail,
                candidatePhone: attempt.candidatePhone,
                resumeUrl: attempt.resumeUrl,
                isEmailVerified: attempt.isEmailVerified,
                bookedSlot: attempt.bookedSlot,
                calendar: {
                    icsFilename: calendarBundle.icsFilename,
                    icsContent: calendarBundle.icsContent,
                    googleCalendarUrl: calendarBundle.googleCalendarUrl,
                    outlookCalendarUrl: calendarBundle.outlookCalendarUrl,
                },
                startedAt: attempt.startedAt,
                expiresAt: attempt.expiresAt,
                durationMinutes,
                totalQuestions: attempt.totalQuestions,
                passingScore: attempt.passingScore,
                maxWarnings: MAX_WARNINGS_BEFORE_AUTOSUBMIT,
                questions: safeQuestions,
            },
        });
    } catch (err) {
        next(err);
    }
});

// POST /api/screening/:attemptId/progress
router.post('/:attemptId/progress', async (req, res, next) => {
    try {
        const { attemptId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(attemptId)) {
            return res.status(400).json({ success: false, message: 'Invalid attempt ID.' });
        }

        const attempt = await ScreeningAttempt.findById(attemptId);
        if (!attempt) {
            return res.status(404).json({ success: false, message: 'Screening attempt not found.' });
        }

        if (attempt.status === 'submitted') {
            return res.json({ success: true, alreadySubmitted: true });
        }

        const rawAnswers =
            req.body?.answers && typeof req.body.answers === 'object' ? req.body.answers : {};
        const answerMap = {};
        for (const [k, v] of Object.entries(rawAnswers)) {
            if (typeof v === 'string' && OPTION_LETTERS.includes(v)) {
                answerMap[String(k)] = v;
            }
        }

        attempt.answers = answerMap;
        await attempt.save();

        return res.json({ success: true });
    } catch (err) {
        next(err);
    }
});

// POST /api/screening/:attemptId/violation
router.post('/:attemptId/violation', async (req, res, next) => {
    try {
        const { attemptId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(attemptId)) {
            return res.status(400).json({ success: false, message: 'Invalid attempt ID.' });
        }

        const attempt = await ScreeningAttempt.findById(attemptId);
        if (!attempt) {
            return res.status(404).json({ success: false, message: 'Screening attempt not found.' });
        }

        if (attempt.status === 'submitted') {
            return res.json({
                success: true,
                data: {
                    warningCount: attempt.warningCount,
                    maxWarnings: MAX_WARNINGS_BEFORE_AUTOSUBMIT,
                    shouldAutoSubmit: false,
                    alreadySubmitted: true,
                },
            });
        }

        const allowedTypes = [
            'tab_switch',
            'window_blur',
            'fullscreen_exit',
            'split_screen',
            'shortcut_blocked',
        ];
        const type = allowedTypes.includes(req.body?.type) ? req.body.type : 'window_blur';
        const message =
            String(req.body?.message || '').trim() ||
            'Proctoring rule violation detected during assessment.';

        attempt.violations.push({ type, message, timestamp: new Date() });
        attempt.warningCount += 1;

        const shouldAutoSubmit = attempt.warningCount > MAX_WARNINGS_BEFORE_AUTOSUBMIT;
        await attempt.save();

        return res.json({
            success: true,
            data: {
                warningCount: attempt.warningCount,
                maxWarnings: MAX_WARNINGS_BEFORE_AUTOSUBMIT,
                shouldAutoSubmit,
            },
        });
    } catch (err) {
        next(err);
    }
});

// POST /api/screening/:attemptId/submit
router.post('/:attemptId/submit', async (req, res, next) => {
    try {
        const { attemptId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(attemptId)) {
            return res.status(400).json({ success: false, message: 'Invalid attempt ID.' });
        }

        const attempt = await ScreeningAttempt.findById(attemptId).populate('jobId', 'title');
        if (!attempt) {
            return res.status(404).json({ success: false, message: 'Screening attempt not found.' });
        }

        if (attempt.status === 'submitted') {
            return res.status(200).json({
                success: true,
                message: attempt.passed
                    ? 'Congratulations! You are selected for the next round.'
                    : 'Thank you for applying. Unfortunately, you did not meet the cutoff this time.',
                data: {
                    attemptId: attempt._id,
                    score: attempt.score,
                    totalQuestions: attempt.totalQuestions,
                    passingScore: attempt.passingScore,
                    passed: attempt.passed,
                    warningCount: attempt.warningCount,
                    submissionReason: attempt.submissionReason,
                    submittedAt: attempt.submittedAt,
                },
            });
        }

        const rawAnswers =
            req.body?.answers && typeof req.body.answers === 'object'
                ? req.body.answers
                : {};

        const reasonInput = String(req.body?.reason || '').trim();
        const submissionReason = ['manual', 'timer_expired', 'proctoring_limit'].includes(
            reasonInput
        )
            ? reasonInput
            : 'manual';

        let score = 0;
        const answerMap = {};
        const reviewItems = [];

        attempt.questions.forEach((q, idx) => {
            const chosenRaw = rawAnswers[String(idx)] ?? rawAnswers[idx];
            const chosen =
                typeof chosenRaw === 'string' && OPTION_LETTERS.includes(chosenRaw)
                    ? chosenRaw
                    : null;

            if (chosen) {
                answerMap[String(idx)] = chosen;
            }

            const isCorrect = chosen === q.correctOption;
            if (isCorrect) {
                score += 1;
            }

            reviewItems.push({
                questionIndex: idx,
                questionText: q.questionText,
                options: q.options,
                selectedOption: chosen,
                correctOption: q.correctOption,
                isCorrect,
                topic: q.topic,
            });
        });

        const passed = score >= attempt.passingScore;
        attempt.answers = answerMap;
        attempt.reviewItems = reviewItems;
        attempt.score = score;
        attempt.passed = passed;
        attempt.status = 'submitted';
        attempt.submissionReason = submissionReason;
        attempt.submittedAt = new Date();

        try {
            const resultMail = await sendScreeningResultEmail({
                candidateName: attempt.candidateName,
                candidateEmail: attempt.candidateEmail,
                jobTitle: attempt.jobId?.title || 'Screening Assessment',
                score: attempt.score,
                totalQuestions: attempt.totalQuestions,
                passingScore: attempt.passingScore,
                passed: attempt.passed,
                reviewItems: attempt.reviewItems,
            });
            attempt.resultEmailSent = Boolean(resultMail?.sent);
        } catch (mailErr) {
            console.error('Failed to send screening result email:', mailErr.message);
        }

        await attempt.save();

        return res.status(200).json({
            success: true,
            message: passed
                ? 'Congratulations! You are selected for the next round.'
                : 'Thank you for applying. Unfortunately, you did not meet the cutoff this time.',
            data: {
                attemptId: attempt._id,
                score: attempt.score,
                totalQuestions: attempt.totalQuestions,
                passingScore: attempt.passingScore,
                passed: attempt.passed,
                warningCount: attempt.warningCount,
                submissionReason: attempt.submissionReason,
                submittedAt: attempt.submittedAt,
                resultEmailSent: attempt.resultEmailSent,
            },
        });
    } catch (err) {
        next(err);
    }
});

// POST /api/screening/attempts - Create candidate slot/screening record
router.post('/attempts', async (req, res, next) => {
    try {
        const jobId = String(req.body?.jobId || '').trim();
        const candidateName = String(req.body?.candidateName || '').trim();
        const candidateEmail = String(req.body?.candidateEmail || '')
            .trim()
            .toLowerCase();
        const candidatePhone = String(req.body?.candidatePhone || '').trim();
        const slotDate = String(req.body?.slotDate || '').trim();
        const slotLabel = String(req.body?.slotLabel || '').trim();
        const statusInput = String(req.body?.status || 'slot_booked').trim();
        const passedInput = Boolean(req.body?.passed);

        if (!mongoose.Types.ObjectId.isValid(jobId)) {
            return res.status(400).json({ success: false, message: 'Valid jobId is required.' });
        }
        if (!candidateName || !candidateEmail) {
            return res.status(400).json({
                success: false,
                message: 'Candidate name and email are required.',
            });
        }
        if (!/^\d{4}-\d{2}-\d{2}$/.test(slotDate) || !HOURLY_SLOTS_9_TO_5.includes(slotLabel)) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a valid date (YYYY-MM-DD) and 9:00 AM - 5:00 PM slot.',
            });
        }

        const job = await JobPosting.findById(jobId);
        if (!job) {
            return res.status(404).json({ success: false, message: 'Job posting not found.' });
        }

        const slotTaken = await ScreeningAttempt.findOne({
            jobId: job._id,
            'bookedSlot.date': slotDate,
            'bookedSlot.slotLabel': slotLabel,
        });
        if (slotTaken) {
            return res.status(409).json({
                success: false,
                message: `Slot "${slotLabel}" on ${slotDate} is already booked for this role.`,
            });
        }

        const totalQuestions = Number(job.totalQuestions) || 25;
        const durationMinutes = Number(job.durationMinutes) || 45;
        const passingScore = Number(job.passingScore) || 18;
        const now = new Date();
        const isSubmitted = statusInput === 'submitted';
        const normalizedStatus = isSubmitted
            ? 'submitted'
            : statusInput === 'in_progress'
                ? 'in_progress'
                : 'slot_booked';

        const created = await ScreeningAttempt.create({
            jobId: job._id,
            candidateName,
            candidateEmail,
            candidatePhone,
            bookedSlot: { date: slotDate, slotLabel },
            status: normalizedStatus,
            passed: isSubmitted ? passedInput : false,
            score: Number(req.body?.score) || 0,
            totalQuestions,
            passingScore,
            startedAt: normalizedStatus === 'in_progress' ? now : null,
            expiresAt:
                normalizedStatus === 'in_progress'
                    ? new Date(now.getTime() + durationMinutes * 60 * 1000)
                    : null,
            submittedAt: isSubmitted ? now : null,
            submissionReason: isSubmitted ? 'manual' : undefined,
            questions: [],
            answers: {},
        });

        const populated = await ScreeningAttempt.findById(created._id)
            .populate('jobId', 'title department experienceLevel')
            .lean();

        return res.status(201).json({
            success: true,
            message: 'Candidate slot record created.',
            data: populated,
        });
    } catch (err) {
        next(err);
    }
});

// GET /api/screening/attempts
router.get('/attempts', async (req, res, next) => {
    try {
        const statusFilter = String(req.query?.status || '').trim();
        const search = String(req.query?.search || '')
            .trim()
            .toLowerCase();

        const query = {};
        if (statusFilter === 'shortlisted') {
            query.status = 'submitted';
            query.passed = true;
        } else if (statusFilter === 'rejected') {
            query.status = 'submitted';
            query.passed = false;
        } else if (statusFilter === 'in_progress') {
            query.status = { $in: ['in_progress', 'slot_booked'] };
        }

        let attempts = await ScreeningAttempt.find(query)
            .populate('jobId', 'title department experienceLevel')
            .sort({ createdAt: -1 })
            .lean();

        if (search) {
            attempts = attempts.filter((a) => {
                const jobTitle = String(a.jobId?.title || '').toLowerCase();
                return (
                    String(a.candidateName || '').toLowerCase().includes(search) ||
                    String(a.candidateEmail || '').toLowerCase().includes(search) ||
                    String(a.candidatePhone || '').toLowerCase().includes(search) ||
                    jobTitle.includes(search)
                );
            });
        }

        return res.json({ success: true, data: attempts });
    } catch (err) {
        next(err);
    }
});

// GET /api/screening/attempts/:attemptId
router.get('/attempts/:attemptId', async (req, res, next) => {
    try {
        const { attemptId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(attemptId)) {
            return res.status(400).json({ success: false, message: 'Invalid attempt ID.' });
        }

        const attempt = await ScreeningAttempt.findById(attemptId)
            .populate('jobId', 'title department experienceLevel passingScore totalQuestions')
            .lean();

        if (!attempt) {
            return res.status(404).json({ success: false, message: 'Candidate record not found.' });
        }

        return res.json({ success: true, data: attempt });
    } catch (err) {
        next(err);
    }
});

// PATCH /api/screening/attempts/:attemptId
router.patch('/attempts/:attemptId', async (req, res, next) => {
    try {
        const { attemptId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(attemptId)) {
            return res.status(400).json({ success: false, message: 'Invalid attempt ID.' });
        }

        const attempt = await ScreeningAttempt.findById(attemptId);
        if (!attempt) {
            return res.status(404).json({ success: false, message: 'Candidate record not found.' });
        }

        if (typeof req.body?.candidateName === 'string' && req.body.candidateName.trim()) {
            attempt.candidateName = req.body.candidateName.trim();
        }
        if (typeof req.body?.candidateEmail === 'string' && req.body.candidateEmail.trim()) {
            attempt.candidateEmail = req.body.candidateEmail.trim().toLowerCase();
        }
        if (typeof req.body?.candidatePhone === 'string') {
            attempt.candidatePhone = req.body.candidatePhone.trim();
        }

        if (typeof req.body?.passed === 'boolean') {
            attempt.passed = req.body.passed;
            if (attempt.status !== 'submitted') {
                attempt.status = 'submitted';
                attempt.submittedAt = attempt.submittedAt || new Date();
            }
        }

        if (['slot_booked', 'in_progress', 'submitted'].includes(req.body?.status)) {
            attempt.status = req.body.status;
            if (req.body.status === 'submitted' && !attempt.submittedAt) {
                attempt.submittedAt = new Date();
            }
        }

        if (req.body?.slotDate && req.body?.slotLabel) {
            const nextDate = String(req.body.slotDate).trim();
            const nextSlot = String(req.body.slotLabel).trim();
            if (!/^\d{4}-\d{2}-\d{2}$/.test(nextDate) || !HOURLY_SLOTS_9_TO_5.includes(nextSlot)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid slot date or time slot.',
                });
            }

            const conflict = await ScreeningAttempt.findOne({
                _id: { $ne: attempt._id },
                jobId: attempt.jobId,
                'bookedSlot.date': nextDate,
                'bookedSlot.slotLabel': nextSlot,
            });
            if (conflict) {
                return res.status(409).json({
                    success: false,
                    message: `Slot "${nextSlot}" on ${nextDate} is already booked for this role.`,
                });
            }

            attempt.bookedSlot = { date: nextDate, slotLabel: nextSlot };
        }

        await attempt.save();

        const updated = await ScreeningAttempt.findById(attempt._id)
            .populate('jobId', 'title department experienceLevel')
            .lean();

        return res.json({
            success: true,
            message: 'Candidate slot record updated.',
            data: updated,
        });
    } catch (err) {
        next(err);
    }
});

// DELETE /api/screening/attempts/:attemptId
router.delete('/attempts/:attemptId', async (req, res, next) => {
    try {
        const { attemptId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(attemptId)) {
            return res.status(400).json({ success: false, message: 'Invalid attempt ID.' });
        }

        const deleted = await ScreeningAttempt.findByIdAndDelete(attemptId);
        if (!deleted) {
            return res.status(404).json({ success: false, message: 'Candidate record not found.' });
        }

        return res.json({
            success: true,
            message: 'Candidate record deleted.',
        });
    } catch (err) {
        next(err);
    }
});

module.exports = router;