/**
 * config/index.js
 * -----------------------------------------------------------
 * Central configuration loader.
 * Loads .env once and exposes a strongly-typed, validated
 * config object to the rest of the app.
 *
 * Benefit: only ONE place to read environment vars from.
 * -----------------------------------------------------------
 */

const path = require('path');
require('dotenv').config({ path: path.resolve(process.cwd(), '.env') });

// Helper: convert "true"/"false" strings into real booleans
const toBool = (val, fallback = false) => {
  if (val === undefined || val === null) return fallback;
  return String(val).toLowerCase() === 'true';
};

// Helper: safely parse integer with fallback
const toInt = (val, fallback) => {
  const n = parseInt(val, 10);
  return Number.isFinite(n) ? n : fallback;
};

// CLI flag detection — overrides .env when passed as `node src/index.js --dry-run`
const argv = process.argv.slice(2);
const cliDryRun = argv.includes('--dry-run');
const cliTestMode = argv.includes('--test');
const cliRetry = argv.includes('--retry');

const config = {
  // SMTP credentials
  smtp: {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: toInt(process.env.SMTP_PORT, 465),
    secure: toBool(process.env.SMTP_SECURE, true),
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },

  // Sender display info
  sender: {
    name: process.env.SENDER_NAME || 'Abhishek Gupta',
    email: process.env.EMAIL_USER,
  },

  // File paths (resolved relative to project root)
  paths: {
    excel: path.resolve(process.cwd(), process.env.EXCEL_FILE || 'hr_list.xlsx'),
    csv: path.resolve(process.cwd(), process.env.CSV_FILE || 'hr_list.csv'),
    resume: path.resolve(process.cwd(), process.env.RESUME_PATH || 'resume.pdf'),
    logsDir: path.resolve(__dirname, '..', 'logs'),
    sentLog: path.resolve(__dirname, '..', 'logs', 'sent.json'),
    failedLog: path.resolve(__dirname, '..', 'logs', 'failed.json'),
  },

  // Sending behavior
  behavior: {
    delayMs: toInt(process.env.DELAY_BETWEEN_EMAILS_MS, 8000),
    dailyLimit: toInt(process.env.DAILY_SEND_LIMIT, 400),
    maxRetries: toInt(process.env.MAX_RETRIES, 2),
    useHtml: toBool(process.env.USE_HTML, true),
  },

  // Runtime modes — CLI flag wins over .env
  modes: {
    dryRun: cliDryRun || toBool(process.env.DRY_RUN, false),
    testMode: cliTestMode || toBool(process.env.TEST_MODE, false),
    retryOnly: cliRetry,
    testRecipient: process.env.TEST_EMAIL_RECIPIENT || process.env.EMAIL_USER,
  },
};

/**
 * Validates that critical config values are set.
 * Throws a descriptive error if anything is missing.
 */
function validate() {
  const errors = [];

  if (!config.smtp.user) errors.push('EMAIL_USER is not set in .env');
  if (!config.smtp.pass || config.smtp.pass === 'your_16_char_app_password_here') {
    errors.push('EMAIL_PASS is not set in .env (use Gmail App Password, not your regular password)');
  }
  if (!config.sender.name) errors.push('SENDER_NAME is not set in .env');

  if (errors.length > 0) {
    throw new Error(
      'Configuration error:\n  - ' + errors.join('\n  - ') +
      '\n\nPlease check your .env file. See .env.example for reference.'
    );
  }
}

module.exports = { config, validate };
