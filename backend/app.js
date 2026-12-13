const express = require('express');
const cors = require('cors');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');
const analysisRoutes = require('./routes/analysisRoutes');
const analysisHistoryRoutes = require('./routes/analysisHistoryRoutes');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/api', analysisRoutes);
app.use('/api/analyses', analysisHistoryRoutes);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
