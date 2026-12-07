const mongoose = require('mongoose');
const JobPosting = require('../models/JobPosting');

const asyncHandler = (fn) => (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
};

const createHttpError = (statusCode, message) => {
    const err = new Error(message);
    err.statusCode = statusCode;
    return err;
};

const ensureValidId = (id) => {
    if (!mongoose.Types.ObjectId.isValid(id)) {
        throw createHttpError(400, 'Invalid job posting ID.');
    }
};

const normalizeSkills = (skills) => {
    if (Array.isArray(skills)) {
        return skills.map((s) => String(s).trim()).filter(Boolean);
    }
    if (typeof skills === 'string') {
        return skills
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
    }
    return [];
};

// GET /api/jobs (Public: active open roles)
const getActiveJobs = asyncHandler(async (req, res) => {
    const { department, search } = req.query;
    const filter = { isActive: true };

    if (department && department !== 'all') {
        filter.department = new RegExp(`^${department.trim()}$`, 'i');
    }

    if (typeof search === 'string' && search.trim()) {
        const regex = new RegExp(search.trim(), 'i');
        filter.$or = [
            { title: regex },
            { department: regex },
            { description: regex },
            { requiredSkills: regex },
        ];
    }

    const jobs = await JobPosting.find(filter).sort({ createdAt: -1 });
    res.status(200).json({
        success: true,
        count: jobs.length,
        data: jobs,
    });
});

// GET /api/jobs/:id (Public: single active job details)
const getActiveJobById = asyncHandler(async (req, res) => {
    ensureValidId(req.params.id);
    const job = await JobPosting.findOne({ _id: req.params.id, isActive: true });

    if (!job) {
        throw createHttpError(404, 'Job posting not found or no longer active.');
    }

    res.status(200).json({
        success: true,
        data: job,
    });
});

// GET /api/admin/jobs (Admin: all active & closed jobs)
const getAllJobsAdmin = asyncHandler(async (req, res) => {
    const jobs = await JobPosting.find().sort({ createdAt: -1 });
    res.status(200).json({
        success: true,
        count: jobs.length,
        data: jobs,
    });
});

// POST /api/admin/jobs (Admin: create job posting)
const createJob = asyncHandler(async (req, res) => {
    const {
        title,
        department,
        experienceLevel,
        locationType,
        coverImage,
        description,
        requiredSkills,
        eligibilityCriteria,
        totalQuestions,
        durationMinutes,
        passingScore,
        isActive,
    } = req.body;

    const parsedTotal = totalQuestions !== undefined ? Number(totalQuestions) : 25;
    const parsedDuration = durationMinutes !== undefined ? Number(durationMinutes) : 45;
    const parsedPassing = passingScore !== undefined ? Number(passingScore) : 18;

    if (Number.isNaN(parsedPassing) || parsedPassing < 1 || parsedPassing > parsedTotal) {
        throw createHttpError(
            400,
            `Passing score must be between 1 and ${parsedTotal}.`
        );
    }

    const job = await JobPosting.create({
        title,
        department,
        experienceLevel,
        locationType: locationType || 'Remote / Hybrid',
        coverImage: coverImage || '',
        description,
        requiredSkills: normalizeSkills(requiredSkills),
        eligibilityCriteria,
        totalQuestions: parsedTotal,
        durationMinutes: parsedDuration,
        passingScore: parsedPassing,
        isActive: isActive !== undefined ? Boolean(isActive) : true,
    });

    res.status(201).json({
        success: true,
        message: 'Job posting created successfully.',
        data: job,
    });
});

// PUT /api/admin/jobs/:id (Admin: update job posting)
const updateJob = asyncHandler(async (req, res) => {
    ensureValidId(req.params.id);

    const updates = { ...req.body };
    if (updates.requiredSkills !== undefined) {
        updates.requiredSkills = normalizeSkills(updates.requiredSkills);
    }
    if (updates.totalQuestions !== undefined) {
        updates.totalQuestions = Number(updates.totalQuestions);
    }
    if (updates.durationMinutes !== undefined) {
        updates.durationMinutes = Number(updates.durationMinutes);
    }
    if (updates.passingScore !== undefined) {
        updates.passingScore = Number(updates.passingScore);
    }

    const updated = await JobPosting.findByIdAndUpdate(req.params.id, updates, {
        new: true,
        runValidators: true,
    });

    if (!updated) {
        throw createHttpError(404, 'Job posting not found.');
    }

    res.status(200).json({
        success: true,
        message: 'Job posting updated successfully.',
        data: updated,
    });
});

// PATCH /api/admin/jobs/:id/toggle (Admin: toggle active / closed)
const toggleJobStatus = asyncHandler(async (req, res) => {
    ensureValidId(req.params.id);
    const job = await JobPosting.findById(req.params.id);

    if (!job) {
        throw createHttpError(404, 'Job posting not found.');
    }

    job.isActive = !job.isActive;
    await job.save();

    res.status(200).json({
        success: true,
        message: `Job posting ${job.isActive ? 'activated' : 'closed'}.`,
        data: job,
    });
});

// DELETE /api/admin/jobs/:id (Admin: delete job posting)
const deleteJob = asyncHandler(async (req, res) => {
    ensureValidId(req.params.id);
    const deleted = await JobPosting.findByIdAndDelete(req.params.id);

    if (!deleted) {
        throw createHttpError(404, 'Job posting not found.');
    }

    res.status(200).json({
        success: true,
        message: 'Job posting deleted successfully.',
    });
});

module.exports = {
    getActiveJobs,
    getActiveJobById,
    getAllJobsAdmin,
    createJob,
    updateJob,
    toggleJobStatus,
    deleteJob,
};