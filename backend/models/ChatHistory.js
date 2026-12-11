const mongoose = require('mongoose');

const sourceSchema = new mongoose.Schema(
  {
    docId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'KnowledgeBase',
      default: null
    },
    title: {
      type: String,
      required: true
    },
    category: {
      type: String,
      default: 'General'
    },
    score: {
      type: Number,
      default: 0
    }
  },
  { _id: false }
);

const chatHistorySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    query: {
      type: String,
      required: [true, 'Query is required'],
      trim: true
    },
    answer: {
      type: String,
      required: [true, 'Answer is required']
    },
    sources: {
      type: [sourceSchema],
      default: []
    },
    matched: {
      type: Boolean,
      default: true
    },
    cached: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('ChatHistory', chatHistorySchema);
