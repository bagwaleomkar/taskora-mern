const mongoose = require('mongoose');

/**
 * Establishes connection to MongoDB using the configured MONGODB_URI.
 * Uses the taskora_db database by default when not specified in the URI.
 */
async function connectDB(uri) {
  const mongoUri = uri || process.env.MONGODB_URI;

  if (!mongoUri) {
    throw new Error('MONGODB_URI environment variable is not defined');
  }

  mongoose.set('strictQuery', true);

  const conn = await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 10000,
  });

  console.log(
    `[DB] Connected to MongoDB: ${conn.connection.host}/${conn.connection.name}`
  );

  return conn;
}

/**
 * Gracefully closes the active MongoDB connection.
 */
async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
}

module.exports = { connectDB, disconnectDB };
