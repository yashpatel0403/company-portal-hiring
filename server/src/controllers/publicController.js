// server/src/controllers/publicController.js
const Service = require('../models/Service');

const getServices = async (req, res, next) => {
    try {
        const { featured } = req.query;
        const filter = featured === 'true' ? { isFeatured: true } : {};
        const services = await Service.find(filter).sort({ order: 1, createdAt: -1 });

        res.status(200).json({
            success: true,
            count: services.length,
            data: services,
        });
    } catch (error) {
        next(error);
    }
};

module.exports = { getServices };