/**
 * services/emailQueueService.js
 * -----------------------------------------------------------
 * The heart of the application — orchestrates the send loop.
 *
 * Responsibilities:
 *   - Skip duplicates (already in sent.json)
 *   - Skip invalid rows
 *   - Enforce daily limit
 *   - Delay between sends (Gmail throttling)
 *   - Retry failed emails up to MAX_RETRIES
 *   - Persist sent/failed logs after every email (crash-safe)
 *   - Show per-email progress
 * -----------------------------------------------------------
 */

const logger = require('../utils/logger');
const { validateRow } = require('../utils/validator');
const { sleep, readJsonLog, appendJsonLog, todayString } = require('../utils/helpers');
const { sendOne } = require('./mailerService');
const { buildEmail } = require('../templates/emailTemplate');

/**
 * Counts how many emails were sent TODAY (used for daily limit).
 */
function sentToday(sentLog) {
  const today = todayString();
  return sentLog.filter((entry) => (entry.sentAt || '').slice(0, 10) === today).length;
}

/**
 * Process a single contact: validate, send, log.
 * Returns: { status: 'sent' | 'skipped' | 'failed', reason?, error? }
 */
async function processContact({ row, index, config, alreadySentEmails, totalCount }) {
  const validation = validateRow(row, index);

  // === Invalid row ===
  if (!validation.valid) {
    logger.warn(`[${index + 1}/${totalCount}] SKIP — ${validation.reason}`);
    const failedEntry = {
      ...(validation.data || {}),
      reason: validation.reason,
      failedAt: new Date().toISOString(),
      attempts: 0,
    };
    appendJsonLog(config.paths.failedLog, failedEntry);
    return { status: 'skipped', reason: validation.reason };
  }

  const contact = validation.data;

  // === Duplicate check ===
  if (alreadySentEmails.has(contact.email)) {
    logger.info(`[${index + 1}/${totalCount}] SKIP — already sent to ${contact.email}`);
    return { status: 'skipped', reason: 'duplicate' };
  }

  // === Build personalized email ===
  const { subject, text, html } = buildEmail({
    name: contact.name,
    company: contact.company,
  });

  // In test mode, override recipient
  const recipient = config.modes.testMode ? config.modes.testRecipient : contact.email;

  logger.progress(index + 1, totalCount, `Sending to ${contact.name} <${recipient}> @ ${contact.company}`);

  // === Send with retry ===
  let lastError = null;
  for (let attempt = 1; attempt <= config.behavior.maxRetries + 1; attempt++) {
    const result = await sendOne({ to: recipient, subject, text, html, config });

    if (result.ok) {
      const entry = {
        sno: contact.sno,
        name: contact.name,
        email: contact.email,
        company: contact.company,
        title: contact.title,
        subject,
        sentAt: new Date().toISOString(),
        messageId: result.info.messageId,
        attempts: attempt,
        dryRun: !!result.info.dryRun,
        testMode: config.modes.testMode,
      };
      appendJsonLog(config.paths.sentLog, entry);
      alreadySentEmails.add(contact.email);
      logger.success(`  ✓ Sent (attempt ${attempt}) — messageId: ${result.info.messageId}`);
      return { status: 'sent' };
    }

    lastError = result.error;
    logger.warn(`  ✗ Attempt ${attempt} failed: ${result.error.message}`);

    // Wait before retrying (exponential-ish backoff)
    if (attempt <= config.behavior.maxRetries) {
      const backoff = Math.min(30_000, config.behavior.delayMs * attempt);
      logger.info(`  ⟳ Retrying in ${backoff}ms…`);
      await sleep(backoff);
    }
  }

  // All attempts exhausted
  const failedEntry = {
    sno: contact.sno,
    name: contact.name,
    email: contact.email,
    company: contact.company,
    title: contact.title,
    reason: lastError ? lastError.message : 'Unknown error',
    failedAt: new Date().toISOString(),
    attempts: config.behavior.maxRetries + 1,
  };
  appendJsonLog(config.paths.failedLog, failedEntry);
  logger.error(`  ✗ All ${config.behavior.maxRetries + 1} attempts failed for ${contact.email}`);
  return { status: 'failed', error: lastError };
}

/**
 * Main queue runner — processes an array of rows with throttling + limits.
 * @param {Array} rows - Contact rows (from Excel/CSV or failed.json)
 * @param {Object} config
 * @returns {Object} summary stats
 */
async function runQueue(rows, config) {
  const sentLog = readJsonLog(config.paths.sentLog);
  const alreadySentEmails = new Set(sentLog.map((e) => e.email));
  const sentTodayCount = sentToday(sentLog);

  logger.info(`Loaded ${sentLog.length} previously-sent records (${sentTodayCount} sent today)`);
  logger.info(`Daily limit: ${config.behavior.dailyLimit} | Delay: ${config.behavior.delayMs}ms`);

  if (config.modes.dryRun)   logger.warn('🔍 DRY-RUN MODE — no real emails will be sent.');
  if (config.modes.testMode) logger.warn(`🧪 TEST MODE — all emails redirect to ${config.modes.testRecipient}`);

  const stats = { total: rows.length, sent: 0, skipped: 0, failed: 0, hitDailyLimit: false };
  let dailySent = sentTodayCount;

  for (let i = 0; i < rows.length; i++) {
    // === Daily limit guard ===
    if (dailySent >= config.behavior.dailyLimit) {
      logger.warn(`⚠️  Daily send limit (${config.behavior.dailyLimit}) reached. Stopping for today.`);
      stats.hitDailyLimit = true;
      break;
    }

    const result = await processContact({
      row: rows[i],
      index: i,
      config,
      alreadySentEmails,
      totalCount: rows.length,
    });

    if (result.status === 'sent') {
      stats.sent++;
      dailySent++;
    } else if (result.status === 'skipped') {
      stats.skipped++;
    } else {
      stats.failed++;
    }

    // === Throttle between emails ===
    // Skip delay after the very last row (no point waiting)
    if (i < rows.length - 1 && result.status === 'sent') {
      logger.debug(`  ⏱  Waiting ${config.behavior.delayMs}ms before next send…`);
      await sleep(config.behavior.delayMs);
    }
  }

  return stats;
}

module.exports = { runQueue };
