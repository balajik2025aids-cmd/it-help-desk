const fs = require('fs');
const path = require('path');
const KnowledgeBase = require('../models/KnowledgeBase');

const STOPWORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'been', 'being', 'but', 'by',
  'can', 'could', 'did', 'do', 'does', 'doing', 'for', 'from', 'get', 'got',
  'had', 'has', 'have', 'he', 'her', 'here', 'him', 'his', 'how', 'i', 'if',
  'in', 'into', 'is', 'it', 'its', 'just', 'me', 'my', 'no', 'not', 'of',
  'on', 'or', 'our', 'out', 'please', 'she', 'so', 'some', 'such', 'that',
  'the', 'their', 'them', 'then', 'there', 'these', 'they', 'this', 'those',
  'to', 'too', 'up', 'us', 'very', 'was', 'we', 'were', 'what', 'when',
  'where', 'which', 'who', 'why', 'will', 'with', 'would', 'you', 'your',
  'im', 'ive', 'dont', 'cant', 'wont', 'isnt', 'arent', 'help', 'issue',
  'problem', 'problems', 'issues', 'error', 'errors', 'working'
]);

/**
 * Normalize and tokenize text into meaningful searchable terms.
 */
const tokenize = (text) => {
  if (!text || typeof text !== 'string') return [];

  const normalized = text
    .toLowerCase()
    .replace(/wi-fi/g, 'wifi')
    .replace(/e-mail/g, 'email')
    .replace(/[^a-z0-9\s]/g, ' ');

  return normalized
    .split(/\s+/)
    .map((token) => token.trim())
    .filter((token) => token.length > 1 && !STOPWORDS.has(token));
};

/**
 * Build term frequency map for a list of tokens.
 */
const buildTermFrequency = (tokens) => {
  const tf = {};
  if (tokens.length === 0) return tf;

  for (const token of tokens) {
    tf[token] = (tf[token] || 0) + 1;
  }

  for (const token of Object.keys(tf)) {
    tf[token] = tf[token] / tokens.length;
  }

  return tf;
};

/**
 * Compute cosine similarity between two sparse TF-IDF vectors.
 */
const cosineSimilarity = (vecA, vecB) => {
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (const key of Object.keys(vecA)) {
    const val = vecA[key];
    normA += val * val;
    if (vecB[key]) {
      dotProduct += val * vecB[key];
    }
  }

  for (const key of Object.keys(vecB)) {
    const val = vecB[key];
    normB += val * val;
  }

  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
};

/**
 * Extract searchable tokens for a knowledge base document,
 * weighting title and tags higher than body text.
 */
const getDocumentTokens = (doc) => {
  const titleText = `${doc.title || ''} ${doc.title || ''}`;
  const tagsText = Array.isArray(doc.tags) ? `${doc.tags.join(' ')} ${doc.tags.join(' ')}` : '';
  const stepsText = Array.isArray(doc.steps) ? doc.steps.join(' ') : '';
  const combined = `${titleText} ${tagsText} ${doc.category || ''} ${doc.content || ''} ${stepsText}`;
  return tokenize(combined);
};

/**
 * Simple TF-IDF + cosine similarity retrieval over provided documents.
 * Returns up to `topK` relevant documents sorted by descending relevance score.
 */
const rankDocuments = (query, documents, topK = 3) => {
  const queryTokens = tokenize(query);
  if (queryTokens.length === 0 || !Array.isArray(documents) || documents.length === 0) {
    return [];
  }

  const docTokenLists = documents.map((doc) => getDocumentTokens(doc));
  const totalDocs = documents.length;

  // Document frequency across the knowledge base
  const df = {};
  for (const tokens of docTokenLists) {
    const uniqueTokens = new Set(tokens);
    for (const token of uniqueTokens) {
      df[token] = (df[token] || 0) + 1;
    }
  }

  const computeIdf = (term) => Math.log((totalDocs + 1) / ((df[term] || 0) + 1)) + 1;

  // Query TF-IDF vector
  const queryTf = buildTermFrequency(queryTokens);
  const queryVec = {};
  for (const term of Object.keys(queryTf)) {
    queryVec[term] = queryTf[term] * computeIdf(term);
  }

  const queryTokenSet = new Set(queryTokens);

  const scored = documents.map((doc, idx) => {
    const tokens = docTokenLists[idx];
    const docTf = buildTermFrequency(tokens);
    const docVec = {};

    for (const term of Object.keys(docTf)) {
      docVec[term] = docTf[term] * computeIdf(term);
    }

    const docTokenSet = new Set(tokens);
    let overlapCount = 0;
    for (const qt of queryTokenSet) {
      if (docTokenSet.has(qt)) {
        overlapCount += 1;
      }
    }

    const sim = cosineSimilarity(queryVec, docVec);
    const overlapRatio = overlapCount / queryTokenSet.size;
    const score = Number((0.7 * sim + 0.3 * overlapRatio).toFixed(4));

    return {
      doc,
      score,
      overlapCount
    };
  });

  // Require at least one meaningful keyword overlap and minimum similarity threshold
  const MIN_SCORE = 0.1;
  return scored
    .filter((item) => item.overlapCount > 0 && item.score >= MIN_SCORE)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)
    .map((item) => ({
      _id: item.doc._id || null,
      title: item.doc.title,
      category: item.doc.category,
      tags: item.doc.tags || [],
      content: item.doc.content,
      steps: item.doc.steps || [],
      score: item.score
    }));
};

/**
 * Load local knowledge base JSON documents from backend/knowledge-base/docs.json.
 */
const loadLocalKnowledgeBase = () => {
  const filePath = path.join(__dirname, '..', 'knowledge-base', 'docs.json');
  const raw = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(raw);
};

/**
 * Seed MongoDB KnowledgeBase collection from local docs.json if empty.
 */
const seedKnowledgeBaseIfEmpty = async () => {
  const count = await KnowledgeBase.countDocuments();
  if (count === 0) {
    const localDocs = loadLocalKnowledgeBase();
    await KnowledgeBase.insertMany(localDocs);
    console.log(`Seeded ${localDocs.length} troubleshooting guides into KnowledgeBase`);
  }
};

/**
 * Retrieve top K relevant knowledge base documents for a user query.
 * Queries MongoDB first, falling back to local docs.json if DB has no documents.
 */
const retrieveRelevantDocs = async (query, topK = 3) => {
  let docs = await KnowledgeBase.find().lean();

  if (!docs || docs.length === 0) {
    docs = loadLocalKnowledgeBase();
  }

  return rankDocuments(query, docs, topK);
};

module.exports = {
  tokenize,
  rankDocuments,
  loadLocalKnowledgeBase,
  seedKnowledgeBaseIfEmpty,
  retrieveRelevantDocs
};
