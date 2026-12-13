const errorHandler = (err, req, res, next) => {
  const errorStatusCode = Number(err.statusCode || err.status);
  const statusCode =
    errorStatusCode >= 400 && errorStatusCode <= 599
      ? errorStatusCode
      : res.statusCode === 200
        ? 500
        : res.statusCode;

  res.status(statusCode).json({
    message: err.message || 'An unexpected error occurred.',
  });
};

module.exports = errorHandler;
