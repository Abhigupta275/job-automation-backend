/**
 * utils/validator.js
 * -----------------------------------------------------------
 * Row & email validation helpers.
 * Uses the `validator` library for robust email checks.
 * -----------------------------------------------------------
 */

const validator = require('validator');

/**
 * Returns true if `email` is syntactically valid AND not blank.
 */
function isValidEmail(email) {
  if (!email || typeof email !== 'string') return false;
  const trimmed = email.trim();
  if (trimmed.length === 0) return false;
  return validator.isEmail(trimmed);
}

/**
 * Validates one row from the Excel/CSV file.
 * Returns: { valid: boolean, reason?: string, data?: cleaned row }
 */
function validateRow(row, index) {
  // Normalize keys: Excel may give "Name " or "name" — be forgiving
  const normalized = {};
  Object.keys(row).forEach((k) => {
    normalized[k.trim().toLowerCase()] = typeof row[k] === 'string' ? row[k].trim() : row[k];
  });

  const sno = normalized.sno ?? index + 1;
  const name = normalized.name;
  const email = normalized.email;
  const title = normalized.title;
  const company = normalized.company;

  if (!name) return { valid: false, reason: 'Missing Name', data: { sno, email } };
  if (!email) return { valid: false, reason: 'Missing Email', data: { sno, name } };
  if (!isValidEmail(email)) {
    return { valid: false, reason: `Invalid email format: ${email}`, data: { sno, name, email } };
  }
  if (!company) return { valid: false, reason: 'Missing Company', data: { sno, name, email } };

  return {
    valid: true,
    data: {
      sno,
      name,
      email: email.toLowerCase(), // normalize for de-duplication
      title: title || 'HR',
      company,
    },
  };
}

module.exports = { isValidEmail, validateRow };
