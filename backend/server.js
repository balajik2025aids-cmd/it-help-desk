require('dotenv').config();

const app = require('./app');
const connectDB = require('./config/db');
const { isUsingMemoryDB, stopMemoryDB } = require('./config/db');
const { connectRedis, disconnectRedis } = require('./config/redis');
const { seedKnowledgeBaseIfEmpty } = require('./services/ragService');
const { seedDemoDataIfEmpty } = require('./utils/seedData');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();
    await seedKnowledgeBaseIfEmpty();
    if (isUsingMemoryDB()) {
      await seedDemoDataIfEmpty();
    }
    connectRedis();

    const server = app.listen(PORT, () => {
      console.log(`IT Helpdesk API server running on port ${PORT} (${process.env.NODE_ENV || 'development'})`);
    });

    const shutdown = async () => {
      console.log('Shutting down server gracefully...');
      await disconnectRedis();
      await stopMemoryDB();
      server.close(() => {
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

startServer();
