/**
 * Standalone seed script to populate sample Users, KnowledgeBase documents, and sample Tickets.
 * Run: npm run seed
 */
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { seedDemoDataIfEmpty } = require('./seedData');

const seedDatabase = async () => {
  try {
    await connectDB();
    await seedDemoDataIfEmpty();
    console.log('Database seeding completed successfully!');
  } catch (error) {
    console.error('Seeding error:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedDatabase();
