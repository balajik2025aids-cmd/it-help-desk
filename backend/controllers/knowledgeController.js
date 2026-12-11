const KnowledgeBase = require('../models/KnowledgeBase');
const { retrieveRelevantDocs } = require('../services/ragService');
const { getCache, setCache, deleteCacheByPattern } = require('../services/redisService');

const KB_SEARCH_TTL = 600; // 10 minutes

/**
 * POST /api/knowledge
 * Add a new troubleshooting document (Admin / Agent).
 */
const createDocument = async (req, res, next) => {
  try {
    const { title, category, tags, content, steps } = req.body;

    const normalizedTags = Array.isArray(tags)
      ? tags.map((t) => String(t).trim()).filter(Boolean)
      : typeof tags === 'string'
        ? tags.split(',').map((t) => t.trim()).filter(Boolean)
        : [];

    const normalizedSteps = Array.isArray(steps)
      ? steps.map((s) => String(s).trim()).filter(Boolean)
      : [];

    const doc = await KnowledgeBase.create({
      title: title.trim(),
      category: (category || 'General').trim(),
      tags: normalizedTags,
      content: content.trim(),
      steps: normalizedSteps,
      createdBy: req.user._id
    });

    // Clear cached searches and AI responses since KB changed
    await deleteCacheByPattern('kb:search:*');
    await deleteCacheByPattern('ai:chat:*');

    return res.status(201).json({
      success: true,
      message: 'Knowledge base document added successfully',
      document: doc
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/knowledge
 * Retrieve all knowledge base documents (optionally filtered by category).
 */
const getDocuments = async (req, res, next) => {
  try {
    const { category } = req.query;
    const filter = {};
    if (category && category !== 'All') {
      filter.category = category;
    }

    const documents = await KnowledgeBase.find(filter).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: documents.length,
      documents
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/knowledge/search?q=...
 * Search knowledge base documents using TF-IDF / cosine similarity with Redis caching.
 */
const searchDocuments = async (req, res, next) => {
  try {
    const q = (req.query.q || '').trim();

    if (!q) {
      return res.status(400).json({
        success: false,
        message: 'Search query parameter "q" is required'
      });
    }

    const cacheKey = `kb:search:${q.toLowerCase()}`;
    const cached = await getCache(cacheKey);

    if (cached) {
      return res.status(200).json({
        success: true,
        cached: true,
        count: cached.length,
        documents: cached
      });
    }

    const results = await retrieveRelevantDocs(q, 5);
    await setCache(cacheKey, results, KB_SEARCH_TTL);

    return res.status(200).json({
      success: true,
      cached: false,
      count: results.length,
      documents: results
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/knowledge/:id
 * Delete a knowledge base document (Admin / Agent).
 */
const deleteDocument = async (req, res, next) => {
  try {
    const doc = await KnowledgeBase.findByIdAndDelete(req.params.id);
    if (!doc) {
      return res.status(404).json({
        success: false,
        message: 'Knowledge base document not found'
      });
    }

    await deleteCacheByPattern('kb:search:*');
    await deleteCacheByPattern('ai:chat:*');

    return res.status(200).json({
      success: true,
      message: 'Knowledge base document deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createDocument,
  getDocuments,
  searchDocuments,
  deleteDocument
};
