const mongoose = require('mongoose');

let memoryServer = null;
let usingMemoryDB = false;

/**
 * Start an in-memory MongoDB instance ONLY in local development when Atlas is unreachable.
 */
const connectMemoryFallback = async () => {
  const { MongoMemoryServer } = require('mongodb-memory-server');
  memoryServer = await MongoMemoryServer.create();
  const memUri = memoryServer.getUri();
  const conn = await mongoose.connect(memUri);
  usingMemoryDB = true;
  console.warn(`Connected to local development MongoDB fallback: ${conn.connection.host}`);
  console.warn('Note: Data in local fallback mode is temporary. Fix MongoDB Atlas access for permanent storage.');
  return conn;
};

/**
 * Connect to MongoDB Atlas (or local development fallback if Atlas is blocked locally).
 */
const connectDB = async () => {
  const isDev = process.env.NODE_ENV !== 'production' && process.env.NODE_ENV !== 'test';
  const uri = process.env.MONGODB_URI;

  if (isDev && process.env.USE_MEMORY_DB === 'true') {
    return connectMemoryFallback();
  }

  if (!uri) {
    if (isDev) {
      console.warn('MONGODB_URI is not defined. Starting local development MongoDB fallback...');
      return connectMemoryFallback();
    }
    throw new Error('MONGODB_URI environment variable is not defined');
  }

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 6000
    });
    usingMemoryDB = false;
    console.log(`MongoDB connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    if (isDev) {
      console.warn('MongoDB Atlas unreachable (check IP whitelist or firewall port 27017). Switching to local development MongoDB fallback...');
      return connectMemoryFallback();
    }
    throw error;
  }
};

const isUsingMemoryDB = () => usingMemoryDB;

const stopMemoryDB = async () => {
  if (memoryServer) {
    await mongoose.disconnect();
    await memoryServer.stop();
    memoryServer = null;
    usingMemoryDB = false;
  }
};

module.exports = connectDB;
module.exports.isUsingMemoryDB = isUsingMemoryDB;
module.exports.stopMemoryDB = stopMemoryDB;
