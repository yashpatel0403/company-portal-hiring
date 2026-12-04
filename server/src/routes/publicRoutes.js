// server/src/routes/publicRoutes.js
const express = require('express');
const { getServices } = require('../controllers/publicController');

const router = express.Router();

router.get('/services', getServices);

module.exports = router;