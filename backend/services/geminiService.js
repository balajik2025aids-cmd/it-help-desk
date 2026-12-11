const axios = require('axios');

/**
 * Generate a step-by-step IT troubleshooting response using Google Gemini API,
 * strictly grounded in the retrieved knowledge base documents.
 */
const generateTroubleshootingAnswer = async (userQuery, retrievedDocs) => {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';

  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    throw new Error('GEMINI_API_KEY is not configured');
  }

  const formattedDocs = retrievedDocs
    .map((doc, index) => {
      const stepsList = Array.isArray(doc.steps) && doc.steps.length > 0
        ? doc.steps.map((s, i) => `  ${i + 1}. ${s}`).join('\n')
        : '  (No numbered steps provided)';

      return [
        `Document ${index + 1}: ${doc.title}`,
        `Category: ${doc.category}`,
        `Summary: ${doc.content}`,
        `Steps:\n${stepsList}`
      ].join('\n');
    })
    .join('\n\n---\n\n');

  const prompt = [
    'You are a helpful, beginner-friendly IT Helpdesk Assistant.',
    'Answer the user\'s technical issue using ONLY the retrieved troubleshooting documents below.',
    'Rules:',
    '1. Provide a clear, numbered step-by-step troubleshooting guide.',
    '2. Do NOT invent facts, commands, or documents outside the provided context.',
    '3. Cite the exact source document title(s) you used at the end of your answer.',
    '4. If the retrieved documents only partially cover the issue, advise creating an IT support ticket for further assistance.',
    '',
    'RETRIEVED KNOWLEDGE BASE DOCUMENTS:',
    formattedDocs,
    '',
    `USER QUESTION: ${userQuery}`,
    '',
    'HELPFUL RESPONSE:'
  ].join('\n');

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const response = await axios.post(
    url,
    {
      contents: [
        {
          parts: [{ text: prompt }]
        }
      ],
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 800
      }
    },
    {
      timeout: 15000,
      headers: {
        'Content-Type': 'application/json'
      }
    }
  );

  const candidateText = response?.data?.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!candidateText) {
    throw new Error('Gemini API returned an empty response');
  }

  return candidateText.trim();
};

module.exports = {
  generateTroubleshootingAnswer
};
