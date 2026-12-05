const express = require('express');
const { getServices, getPortfolio, createInquiry } = require('../controllers/publicController');

const router = express.Router();

router.get('/services', getServices);
router.get('/portfolio', getPortfolio);
router.post('/inquiries', createInquiry);

module.exports = router;