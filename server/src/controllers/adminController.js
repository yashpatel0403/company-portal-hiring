const mongoose = require('mongoose');
const Service = require('../models/Service');
const Portfolio = require('../models/Portfolio');
const Inquiry = require('../models/Inquiry');

const asyncHandler = (fn) => (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
};

const createHttpError = (statusCode, message) => {
    const err = new Error(message);
    err.statusCode = statusCode;
    return err;
};

const ensureValidObjectId = (id, label = 'resource') => {
    if (!mongoose.Types.ObjectId.isValid(id)) {
        throw createHttpError(400, `Invalid ${label} ID.`);
    }
};

// GET /api/admin/dashboard
const getDashboardSummary = asyncHandler(async (req, res) => {
    const [
        totalServices,
        featuredServices,
        totalPortfolio,
        featuredPortfolio,
        totalInquiries,
        newInquiries,
        inProgressInquiries,
        quotedInquiries,
        closedInquiries,
        recentInquiries,
    ] = await Promise.all([
        Service.countDocuments(),
        Service.countDocuments({ isFeatured: true }),
        Portfolio.countDocuments(),
        Portfolio.countDocuments({ isFeatured: true }),
        Inquiry.countDocuments(),
        Inquiry.countDocuments({ status: 'new' }),
        Inquiry.countDocuments({ status: 'in_progress' }),
        Inquiry.countDocuments({ status: 'quoted' }),
        Inquiry.countDocuments({ status: 'closed' }),
        Inquiry.find().sort({ createdAt: -1 }).limit(5),
    ]);

    res.status(200).json({
        success: true,
        data: {
            counts: {
                services: totalServices,
                featuredServices,
                portfolio: totalPortfolio,
                featuredPortfolio,
                inquiries: totalInquiries,
                newInquiries,
                inProgressInquiries,
                quotedInquiries,
                closedInquiries,
            },
            recentInquiries,
        },
    });
});

// --- SERVICES CRUD ---

// GET /api/admin/services
const getAllServicesAdmin = asyncHandler(async (req, res) => {
    const services = await Service.find().sort({ order: 1, createdAt: -1 });
    res.status(200).json({
        success: true,
        count: services.length,
        data: services,
    });
});

// POST /api/admin/services
const createService = asyncHandler(async (req, res) => {
    const created = await Service.create(req.body);
    res.status(201).json({
        success: true,
        message: 'Service created successfully.',
        data: created,
    });
});

// PUT /api/admin/services/:id
const updateService = asyncHandler(async (req, res) => {
    ensureValidObjectId(req.params.id, 'service');
    const updated = await Service.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true,
    });

    if (!updated) {
        throw createHttpError(404, 'Service not found.');
    }

    res.status(200).json({
        success: true,
        message: 'Service updated successfully.',
        data: updated,
    });
});

// DELETE /api/admin/services/:id
const deleteService = asyncHandler(async (req, res) => {
    ensureValidObjectId(req.params.id, 'service');
    const deleted = await Service.findByIdAndDelete(req.params.id);

    if (!deleted) {
        throw createHttpError(404, 'Service not found.');
    }

    res.status(200).json({
        success: true,
        message: 'Service deleted successfully.',
    });
});

// --- PORTFOLIO CRUD ---

// GET /api/admin/portfolio
const getAllPortfolioAdmin = asyncHandler(async (req, res) => {
    const items = await Portfolio.find().sort({ isFeatured: -1, createdAt: -1 });
    res.status(200).json({
        success: true,
        count: items.length,
        data: items,
    });
});

// POST /api/admin/portfolio
const createPortfolioItem = asyncHandler(async (req, res) => {
    const created = await Portfolio.create(req.body);
    res.status(201).json({
        success: true,
        message: 'Portfolio item created successfully.',
        data: created,
    });
});

// PUT /api/admin/portfolio/:id
const updatePortfolioItem = asyncHandler(async (req, res) => {
    ensureValidObjectId(req.params.id, 'portfolio item');
    const updated = await Portfolio.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true,
    });

    if (!updated) {
        throw createHttpError(404, 'Portfolio item not found.');
    }

    res.status(200).json({
        success: true,
        message: 'Portfolio item updated successfully.',
        data: updated,
    });
});

// DELETE /api/admin/portfolio/:id
const deletePortfolioItem = asyncHandler(async (req, res) => {
    ensureValidObjectId(req.params.id, 'portfolio item');
    const deleted = await Portfolio.findByIdAndDelete(req.params.id);

    if (!deleted) {
        throw createHttpError(404, 'Portfolio item not found.');
    }

    res.status(200).json({
        success: true,
        message: 'Portfolio item deleted successfully.',
    });
});

// --- INQUIRIES MANAGEMENT ---

const VALID_INQUIRY_STATUSES = ['new', 'in_progress', 'quoted', 'closed'];

// GET /api/admin/inquiries?status=new&search=yash
const getInquiriesAdmin = asyncHandler(async (req, res) => {
    const { status, search } = req.query;
    const filter = {};

    if (status && status !== 'all') {
        if (!VALID_INQUIRY_STATUSES.includes(status)) {
            throw createHttpError(400, 'Invalid inquiry status filter.');
        }
        filter.status = status;
    }

    if (typeof search === 'string' && search.trim()) {
        const regex = new RegExp(search.trim(), 'i');
        filter.$or = [
            { fullName: regex },
            { email: regex },
            { company: regex },
            { serviceInterest: regex },
        ];
    }

    const inquiries = await Inquiry.find(filter).sort({ createdAt: -1 });

    res.status(200).json({
        success: true,
        count: inquiries.length,
        data: inquiries,
    });
});

// PATCH /api/admin/inquiries/:id
const updateInquiryAdmin = asyncHandler(async (req, res) => {
    ensureValidObjectId(req.params.id, 'inquiry');

    const updates = {};
    if (req.body.status !== undefined) {
        if (!VALID_INQUIRY_STATUSES.includes(req.body.status)) {
            throw createHttpError(400, 'Invalid inquiry status.');
        }
        updates.status = req.body.status;
    }

    if (req.body.adminNotes !== undefined) {
        if (typeof req.body.adminNotes !== 'string') {
            throw createHttpError(400, 'adminNotes must be a string.');
        }
        updates.adminNotes = req.body.adminNotes;
    }

    const updated = await Inquiry.findByIdAndUpdate(req.params.id, updates, {
        new: true,
        runValidators: true,
    });

    if (!updated) {
        throw createHttpError(404, 'Inquiry not found.');
    }

    res.status(200).json({
        success: true,
        message: 'Inquiry updated successfully.',
        data: updated,
    });
});

// DELETE /api/admin/inquiries/:id
const deleteInquiryAdmin = asyncHandler(async (req, res) => {
    ensureValidObjectId(req.params.id, 'inquiry');
    const deleted = await Inquiry.findByIdAndDelete(req.params.id);

    if (!deleted) {
        throw createHttpError(404, 'Inquiry not found.');
    }

    res.status(200).json({
        success: true,
        message: 'Inquiry deleted successfully.',
    });
});

module.exports = {
    getDashboardSummary,
    getAllServicesAdmin,
    createService,
    updateService,
    deleteService,
    getAllPortfolioAdmin,
    createPortfolioItem,
    updatePortfolioItem,
    deletePortfolioItem,
    getInquiriesAdmin,
    updateInquiryAdmin,
    deleteInquiryAdmin,
};