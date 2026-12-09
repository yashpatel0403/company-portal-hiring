const express = require('express');
const mongoose = require('mongoose');
const JobPosting = require('../models/JobPosting');
const McqQuestion = require('../models/McqQuestion');

const router = express.Router();
const GEMINI_MODEL = process.env.GEMINI_MCQ_MODEL || 'gemini-2.5-flash';

async function generateMcqsWithGemini(job, count = 25) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        throw new Error('GEMINI_API_KEY is not configured in server environment.');
    }

    const skills = Array.isArray(job.requiredSkills)
        ? job.requiredSkills.join(', ')
        : job.requiredSkills || '';

    const prompt = `
Generate exactly ${count} medium-difficulty Multiple-Choice Questions (MCQs) for candidate screening for the following job role:
- Role Title: ${job.title}
- Department: ${job.department || 'Engineering'}
- Experience Level: ${job.experienceLevel || '1-3 Years'}
- Required Skills / Tech Stack: ${skills || 'General Software Engineering'}
- Role Description: ${job.description || ''}

Rules for every question:
1. Medium technical difficulty suitable for screening.
2. Provide exactly 4 distinct, concise answer choices in "options" (do NOT prefix option strings with "A)", "B)", etc.).
3. Set "correctOption" to one of "A", "B", "C", or "D" corresponding to the 1st, 2nd, 3rd, or 4th item in "options".
4. Include a short "topic" tag (e.g., "React", "Node.js", "REST APIs", "Database").
`;

    const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: {
                    responseMimeType: 'application/json',
                    responseSchema: {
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
            }),
        }
    );

    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.error?.message || `Gemini API error (${response.status})`);
    }

    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
        throw new Error('Gemini returned an empty response.');
    }

    const parsed = JSON.parse(rawText);
    if (!Array.isArray(parsed) || parsed.length === 0) {
        throw new Error('Failed to parse generated MCQ array.');
    }

    return parsed
        .filter(
            (q) =>
                q.questionText &&
                Array.isArray(q.options) &&
                q.options.length === 4 &&
                ['A', 'B', 'C', 'D'].includes(q.correctOption)
        )
        .slice(0, count);
}

// GET /api/admin/jobs/:jobId/mcqs - List saved MCQs for a job
router.get('/jobs/:jobId/mcqs', async (req, res, next) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.jobId)) {
            return res.status(400).json({ success: false, message: 'Invalid job ID.' });
        }
        const questions = await McqQuestion.find({ jobId: req.params.jobId }).sort({
            createdAt: 1,
        });
        res.json({ success: true, count: questions.length, data: questions });
    } catch (err) {
        next(err);
    }
});

// POST /api/admin/jobs/:jobId/mcqs/generate - Generate & save 25 MCQs via Gemini
router.post('/jobs/:jobId/mcqs/generate', async (req, res, next) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.jobId)) {
            return res.status(400).json({ success: false, message: 'Invalid job ID.' });
        }

        const count = Math.min(Math.max(Number(req.body?.count) || 25, 5), 50);
        const replaceExisting = Boolean(req.body?.replaceExisting);

        const job = await JobPosting.findById(req.params.jobId);
        if (!job) {
            return res.status(404).json({ success: false, message: 'Job posting not found.' });
        }

        const generated = await generateMcqsWithGemini(job, count);

        if (replaceExisting) {
            await McqQuestion.deleteMany({ jobId: job._id, source: 'ai' });
        }

        const docs = generated.map((item) => ({
            jobId: job._id,
            questionText: item.questionText.trim(),
            options: item.options.map((opt) => String(opt).trim()),
            correctOption: item.correctOption,
            difficulty: 'medium',
            topic: (item.topic || job.department || 'General').trim(),
            source: 'ai',
        }));

        await McqQuestion.insertMany(docs);
        const allQuestions = await McqQuestion.find({ jobId: job._id }).sort({ createdAt: 1 });

        res.status(201).json({
            success: true,
            message: `Generated ${docs.length} MCQs for "${job.title}".`,
            data: allQuestions,
        });
    } catch (err) {
        next(err);
    }
});

// DELETE /api/admin/mcqs/:id - Delete a single MCQ
router.delete('/mcqs/:id', async (req, res, next) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: 'Invalid question ID.' });
        }
        const deleted = await McqQuestion.findByIdAndDelete(req.params.id);
        if (!deleted) {
            return res.status(404).json({ success: false, message: 'Question not found.' });
        }
        res.json({ success: true, message: 'Question deleted.' });
    } catch (err) {
        next(err);
    }
});

module.exports = router;