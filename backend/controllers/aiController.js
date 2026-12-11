const ChatHistory = require('../models/ChatHistory');
const { retrieveRelevantDocs } = require('../services/ragService');
const { generateTroubleshootingAnswer } = require('../services/geminiService');
const { getCache, setCache } = require('../services/redisService');

const AI_CACHE_TTL = 3600; // 1 hour

const buildCacheKey = (query) => {
  const normalized = query.toLowerCase().trim().replace(/\s+/g, ' ');
  return `ai:chat:${normalized}`;
};

/**
 * POST /api/ai/chat
 * RAG workflow:
 * 1. Retrieve top 3 relevant docs from KnowledgeBase.
 * 2. If none match, clearly report no matching guide found (do not call LLM).
 * 3. Check Redis cache for query response.
 * 4. On cache miss, call Gemini API with user question + retrieved docs.
 * 5. Cache answer in Redis and save to ChatHistory in MongoDB.
 */
const chatWithAI = async (req, res, next) => {
  try {
    const query = req.body.message.trim();

    // Step 1: Retrieve top 3 relevant documents from local knowledge base
    const retrievedDocs = await retrieveRelevantDocs(query, 3);

    // Step 2: Handle no matching document scenario without hallucinating
    if (!retrievedDocs || retrievedDocs.length === 0) {
      const noMatchMessage =
        'No matching troubleshooting guide was found in the IT Knowledge Base for your issue. ' +
        'Please try rephrasing your question with more specific keywords (e.g., Wi-Fi, printer, Windows startup, password) ' +
        'or click "Create Support Ticket" to get help from an IT Support Agent.';

      await ChatHistory.create({
        user: req.user._id,
        query,
        answer: noMatchMessage,
        sources: [],
        matched: false,
        cached: false
      });

      return res.status(200).json({
        success: true,
        matched: false,
        cached: false,
        query,
        answer: noMatchMessage,
        sources: []
      });
    }

    const formattedSources = retrievedDocs.map((doc) => ({
      docId: doc._id || null,
      title: doc.title,
      category: doc.category,
      score: doc.score
    }));

    // Step 3: Check Redis cache
    const cacheKey = buildCacheKey(query);
    const cachedResponse = await getCache(cacheKey);

    if (cachedResponse && cachedResponse.answer) {
      await ChatHistory.create({
        user: req.user._id,
        query,
        answer: cachedResponse.answer,
        sources: cachedResponse.sources || formattedSources,
        matched: true,
        cached: true
      });

      return res.status(200).json({
        success: true,
        matched: true,
        cached: true,
        query,
        answer: cachedResponse.answer,
        sources: cachedResponse.sources || formattedSources
      });
    }

    // Step 4: Call Gemini API with user query + retrieved documents
    let answer;
    try {
      answer = await generateTroubleshootingAnswer(query, retrievedDocs);
    } catch (aiError) {
      return res.status(502).json({
        success: false,
        message: `AI troubleshooting service error: ${aiError.message}`,
        sources: formattedSources
      });
    }

    // Step 5: Store response in Redis cache
    await setCache(cacheKey, { answer, sources: formattedSources }, AI_CACHE_TTL);

    // Step 6: Save conversation to MongoDB ChatHistory
    await ChatHistory.create({
      user: req.user._id,
      query,
      answer,
      sources: formattedSources,
      matched: true,
      cached: false
    });

    return res.status(200).json({
      success: true,
      matched: true,
      cached: false,
      query,
      answer,
      sources: formattedSources
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/ai/history
 * Return chat history for the authenticated user.
 */
const getChatHistory = async (req, res, next) => {
  try {
    const history = await ChatHistory.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50);

    return res.status(200).json({
      success: true,
      count: history.length,
      history
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  chatWithAI,
  getChatHistory
};
