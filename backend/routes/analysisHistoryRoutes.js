const express = require('express');
const {
  getAnalysisById,
  listAnalyses,
} = require('../controllers/analysisHistoryController');

const router = express.Router();

router.get('/', listAnalyses);
router.get('/:id', getAnalysisById);

module.exports = router;
