/**
 * Validate that required body fields are present and non-empty strings.
 */
const validateRequiredFields = (fields) => {
  return (req, res, next) => {
    const missing = [];

    for (const field of fields) {
      const value = req.body[field];
      if (value === undefined || value === null || (typeof value === 'string' && value.trim() === '')) {
        missing.push(field);
      }
    }

    if (missing.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Missing required field(s): ${missing.join(', ')}`
      });
    }

    next();
  };
};

module.exports = {
  validateRequiredFields
};
