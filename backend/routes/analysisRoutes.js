const express = require('express');
const { analyzeProjectImpact } = require('../controllers/analysisController');

const router = express.Router();

router.post('/analyze/impact', analyzeProjectImpact);

module.exports = router;
