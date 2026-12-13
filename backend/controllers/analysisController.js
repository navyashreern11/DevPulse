const analyzeImpact = require('../services/impactAnalyzer');
const { scoreAnalysis } = require('../services/riskScoringService');
const AnalysisHistory = require('../models/AnalysisHistory');

const analyzeProjectImpact = async (req, res, next) => {
  const analysis = analyzeImpact(req.body);
  const { riskAssessment, testingChecklist } = scoreAnalysis(analysis);
  const response = {
    ...analysis,
    riskAssessment,
    testingChecklist,
  };

  try {
    await AnalysisHistory.create({
      changedFiles: response.changedFiles,
      graph: response.graph,
      impactedFiles: response.impactedFiles,
      unresolvedImports: response.unresolvedImports,
      riskAssessment: response.riskAssessment,
      testingChecklist: response.testingChecklist,
    });
  } catch (error) {
    console.error('Unable to save analysis history:', error);
    const responseError = new Error('Unable to save analysis history.');
    responseError.statusCode = 500;
    next(responseError);
    return;
  }

  res.status(200).json(response);
};

module.exports = { analyzeProjectImpact };
