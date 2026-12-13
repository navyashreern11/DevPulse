const mongoose = require('mongoose');

const connectDB = async () => {
  const { MONGODB_URI } = process.env;

  if (!MONGODB_URI) {
    throw new Error('MONGODB_URI is not set in the environment.');
  }

  await mongoose.connect(MONGODB_URI, { dbName: 'devpulse' });
  console.log('Connected to MongoDB.');
};

module.exports = connectDB;
