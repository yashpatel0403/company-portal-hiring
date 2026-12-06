const express = require('express');
const {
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
} = require('../controllers/adminController');

// Adjust path/names to match your middleware file(s)
const { protect, adminOnly } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect, adminOnly);

// Dashboard summary
router.get('/dashboard', getDashboardSummary);

// Services CRUD
router.get('/services', getAllServicesAdmin);
router.post('/services', createService);
router.put('/services/:id', updateService);
router.delete('/services/:id', deleteService);

// Portfolio CRUD
router.get('/portfolio', getAllPortfolioAdmin);
router.post('/portfolio', createPortfolioItem);
router.put('/portfolio/:id', updatePortfolioItem);
router.delete('/portfolio/:id', deletePortfolioItem);

// Inquiries management
router.get('/inquiries', getInquiriesAdmin);
router.patch('/inquiries/:id', updateInquiryAdmin);
router.delete('/inquiries/:id', deleteInquiryAdmin);

module.exports = router;