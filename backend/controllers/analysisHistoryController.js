const mongoose = require('mongoose');
const AnalysisHistory = require('../models/AnalysisHistory');

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

const createClientError = (message) => {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
};

const parsePositiveInteger = (value, name, defaultValue) => {
  if (value === undefined) {
    return defaultValue;
  }

  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    throw createClientError(`${name} must be a positive integer.`);
  }

  const parsedValue = Number(value);

  if (!Number.isSafeInteger(parsedValue) || parsedValue < 1) {
    throw createClientError(`${name} must be a positive integer.`);
  }

  return parsedValue;
};

const reportDatabaseError = (action, error, next) => {
  console.error(`Unable to ${action}:`, error);

  const responseError = new Error(`Unable to ${action}.`);
  responseError.statusCode = 500;
  next(responseError);
};

const listAnalyses = async (req, res, next) => {
  const page = parsePositiveInteger(req.query.page, 'page', DEFAULT_PAGE);
  const requestedLimit = parsePositiveInteger(
    req.query.limit,
    'limit',
    DEFAULT_LIMIT,
  );
  const limit = Math.min(requestedLimit, MAX_LIMIT);
  const skip = (page - 1) * limit;

  if (!Number.isSafeInteger(skip)) {
    throw createClientError('page is too large.');
  }

  try {
    const [items, total] = await Promise.all([
      AnalysisHistory.find({})
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      AnalysisHistory.countDocuments({}),
    ]);

    res.status(200).json({
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    reportDatabaseError('list analysis history', error, next);
  }
};

const getAnalysisById = async (req, res, next) => {
  const { id } = req.params;

  if (!mongoose.isObjectIdOrHexString(id)) {
    throw createClientError('Analysis ID must be a valid MongoDB ObjectId.');
  }

  try {
    const analysis = await AnalysisHistory.findById(id).lean().exec();

    if (!analysis) {
      res.status(404).json({ message: 'Analysis history record not found.' });
      return;
    }

    res.status(200).json(analysis);
  } catch (error) {
    reportDatabaseError('retrieve analysis history', error, next);
  }
};

module.exports = {
  listAnalyses,
  getAnalysisById,
};
