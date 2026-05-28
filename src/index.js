/**
 * src/index.js
 * -----------------------------------------------------------
 * Application entry point.
 *
 * CLI flags:
 *   --dry-run    → simulate sending (no real emails)
 *   --test       → send everything to TEST_EMAIL_RECIPIENT
 *   --retry      → re-process failed.json instead of Excel
 *
 * Usage:
 *   npm start
 *   npm run dry-run
 *   npm run test-email
 *   npm run retry
 * -----------------------------------------------------------
 */

const { config, validate } = require('./config');
const logger = require('./utils/logger');
const { fileExists, readJsonLog, writeJsonLog } = require('./utils/helpers');
const { loadContacts } = require('./services/excelService');
const { verifyConnection, close: closeMailer } = require('./services/mailerService');
const { runQueue } = require('./services/emailQueueService');

async function main() {
  logger.banner('📧  Job Application Email Automation — v1.0.0');
  logger.info(`Run log → ${logger.logFilePath}`);

  // === 1. Validate config (.env) ===
  try {
    validate();
  } catch (err) {
    logger.error(err.message);
    process.exit(1);
  }

  // === 2. Pre-flight file checks ===
  if (!fileExists(config.paths.resume)) {
    logger.warn(`Resume PDF not found at: ${config.paths.resume}`);
    logger.warn('Emails will be sent WITHOUT attachment. Add resume.pdf to project root to fix.');
  } else {
    logger.success(`Resume found: ${config.paths.resume}`);
  }

  // === 3. Verify SMTP connection (unless dry-run) ===
  if (!config.modes.dryRun) {
    const ok = await verifyConnection(config);
    if (!ok) {
      logger.error('Cannot continue without working SMTP. Exiting.');
      process.exit(1);
    }
  } else {
    logger.info('Skipping SMTP verification (dry-run mode)');
  }

  // === 4. Build the row list ===
  let rows;
  if (config.modes.retryOnly) {
    logger.banner('🔁  Retry Mode — reprocessing failed.json');
    const failed = readJsonLog(config.paths.failedLog);
    if (failed.length === 0) {
      logger.info('No failed entries to retry. Exiting.');
      return;
    }
    // Convert failed entries back into row-like objects
    rows = failed.map((f, i) => ({
      SNo: f.sno || i + 1,
      Name: f.name,
      Email: f.email,
      Title: f.title || 'HR',
      Company: f.company,
    }));
    // Clear failed log — entries that fail again will be re-added by the queue
    writeJsonLog(config.paths.failedLog, []);
    logger.info(`Retrying ${rows.length} previously failed contacts`);
  } else {
    logger.banner('📂  Loading contacts');
    try {
      rows = loadContacts({
        excelPath: config.paths.excel,
        csvPath: config.paths.csv,
      });
    } catch (err) {
      logger.error(err.message);
      process.exit(1);
    }
  }

  if (rows.length === 0) {
    logger.warn('No rows to process. Exiting.');
    return;
  }

  // === 5. Run the email queue ===
  logger.banner(`🚀  Starting send loop — ${rows.length} contacts`);
  const stats = await runQueue(rows, config);

  // === 6. Print summary ===
  logger.banner('📊  Summary');
  logger.info(`Total rows processed : ${stats.total}`);
  logger.success(`Sent successfully    : ${stats.sent}`);
  logger.warn(`Skipped              : ${stats.skipped}`);
  logger.error(`Failed               : ${stats.failed}`);
  if (stats.hitDailyLimit) {
    logger.warn(`⚠️  Stopped early — daily limit (${config.behavior.dailyLimit}) reached.`);
  }
  logger.info(`Sent log    → ${config.paths.sentLog}`);
  logger.info(`Failed log  → ${config.paths.failedLog}`);
  logger.info(`Run log     → ${logger.logFilePath}`);

  if (stats.failed > 0) {
    logger.info('💡 Tip: run `npm run retry` to retry the failed emails.');
  }
}

// === Top-level error handler ===
main()
  .catch((err) => {
    logger.error(`Fatal error: ${err.stack || err.message}`);
    process.exitCode = 1;
  })
  .finally(() => {
    closeMailer();
  });

// Graceful shutdown on Ctrl+C — flush logs and close connections
process.on('SIGINT', () => {
  logger.warn('\nReceived SIGINT — shutting down gracefully…');
  closeMailer();
  process.exit(0);
});
