const Service = require('../models/Service');
const Portfolio = require('../models/Portfolio');
const Inquiry = require('../models/Inquiry');
const { sendInquiryNotification } = require('../utils/mailer');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const asyncHandler = (fn) => (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
};

const createHttpError = (statusCode, message) => {
    const err = new Error(message);
    err.statusCode = statusCode;
    return err;
};

const getServices = asyncHandler(async (req, res) => {
    const filter = {};
    if (req.query.featured === 'true') {
        filter.isFeatured = true;
    }

    const services = await Service.find(filter).sort({ order: 1, createdAt: -1 });

    res.status(200).json({
        success: true,
        count: services.length,
        data: services,
    });
});

const getPortfolio = asyncHandler(async (req, res) => {
    const { category, featured } = req.query;
    const filter = {};

    if (typeof category === 'string' && category.trim() && category !== 'All') {
        filter.category = category.trim();
    }

    if (featured === 'true') {
        filter.isFeatured = true;
    }

    const items = await Portfolio.find(filter).sort({ isFeatured: -1, createdAt: -1 });

    res.status(200).json({
        success: true,
        count: items.length,
        data: items,
    });
});

const createInquiry = asyncHandler(async (req, res) => {
    const fullName = typeof req.body.fullName === 'string' ? req.body.fullName.trim() : '';
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const phone = typeof req.body.phone === 'string' ? req.body.phone.trim() : '';
    const company = typeof req.body.company === 'string' ? req.body.company.trim() : '';
    const serviceInterest =
        typeof req.body.serviceInterest === 'string' ? req.body.serviceInterest.trim() : '';
    const estimatedBudget =
        typeof req.body.estimatedBudget === 'string' ? req.body.estimatedBudget.trim() : '';
    const projectDetails =
        typeof req.body.projectDetails === 'string' ? req.body.projectDetails.trim() : '';

    if (!fullName || !email || !phone || !serviceInterest || !projectDetails) {
        throw createHttpError(
            400,
            'Please provide full name, email, phone, service interest, and project details.'
        );
    }

    if (!EMAIL_REGEX.test(email)) {
        throw createHttpError(400, 'Please provide a valid email address.');
    }

    if (fullName.length > 120 || phone.length > 30 || projectDetails.length > 5000) {
        throw createHttpError(400, 'One or more fields exceed the allowed character limit.');
    }

    const inquiry = await Inquiry.create({
        fullName,
        email,
        phone,
        company,
        serviceInterest,
        estimatedBudget,
        projectDetails,
    });

    if (typeof sendInquiryNotification === 'function') {
        sendInquiryNotification(inquiry).catch((mailErr) => {
            console.error('Failed to send inquiry email:', mailErr.message);
        });
    }

    res.status(201).json({
        success: true,
        message: 'Your inquiry has been submitted. Our team will reach out shortly.',
        data: inquiry,
    });
});

module.exports = {
    getServices,
    getPortfolio,
    createInquiry,
};