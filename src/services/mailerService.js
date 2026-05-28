/**
 * services/mailerService.js
 * -----------------------------------------------------------
 * Wraps nodemailer with:
 *   - SMTP transporter creation
 *   - Connection verification
 *   - Single email send with attachment support
 *   - Dry-run simulation
 * -----------------------------------------------------------
 */

const nodemailer = require('nodemailer');
const fs = require('fs');
const path = require('path');
const logger = require('../utils/logger');
const { fileExists } = require('../utils/helpers');

let transporter = null;

/**
 * Lazily create a singleton transporter.
 * Reusing the connection is much faster than creating per-email.
 */
function getTransporter(config) {
  if (transporter) return transporter;

  transporter = nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.secure, // true for 465, false for 587 (STARTTLS)
    auth: {
      user: config.smtp.user,
      pass: config.smtp.pass,
    },
    // Pool connections — reuse TCP sockets for bulk sending
    pool: true,
    maxConnections: 1,
    maxMessages: 50,
    // Reasonable timeouts so a single hung request doesn't kill the queue
    connectionTimeout: 15_000,
    greetingTimeout: 10_000,
    socketTimeout: 30_000,
  });

  return transporter;
}

/**
 * Verifies SMTP credentials before starting the send loop.
 * Fails fast if password / 2FA / app-password is wrong.
 */
async function verifyConnection(config) {
  const t = getTransporter(config);
  try {
    await t.verify();
    logger.success(`SMTP verified — connected to ${config.smtp.host}:${config.smtp.port} as ${config.smtp.user}`);
    return true;
  } catch (err) {
    logger.error(`SMTP verification failed: ${err.message}`);
    if (/Invalid login|Username and Password not accepted/i.test(err.message)) {
      logger.error('Hint: Gmail requires an App Password (not your regular password). See README.');
    }
    return false;
  }
}

/**
 * Build the attachment array, only including files that actually exist.
 * Prevents nodemailer from throwing on missing resume.pdf.
 */
function buildAttachments(resumePath) {
  if (!resumePath) return [];
  if (!fileExists(resumePath)) {
    logger.warn(`Attachment not found at "${resumePath}" — email will be sent WITHOUT resume.`);
    return [];
  }
  return [
    {
      filename: path.basename(resumePath),
      path: resumePath,
      contentType: 'application/pdf',
    },
  ];
}

/**
 * Sends ONE email. Returns { ok, info?, error? }.
 * Honors dry-run mode (logs but doesn't actually send).
 */
async function sendOne({ to, subject, text, html, config }) {
  const attachments = buildAttachments(config.paths.resume);

  const mailOptions = {
    from: `"${config.sender.name}" <${config.sender.email}>`,
    to,
    subject,
    text,
    attachments,
  };

  // Only include html when configured — some recipients prefer plain
  if (config.behavior.useHtml && html) {
    mailOptions.html = html;
  }

  if (config.modes.dryRun) {
    logger.warn(`[DRY-RUN] Would send to ${to} — subject: "${subject}" — attachments: ${attachments.length}`);
    return { ok: true, info: { messageId: 'dry-run-' + Date.now(), dryRun: true } };
  }

  try {
    const t = getTransporter(config);
    const info = await t.sendMail(mailOptions);
    return { ok: true, info };
  } catch (err) {
    return { ok: false, error: err };
  }
}

/**
 * Cleanly close pooled SMTP connections at end of run.
 */
function close() {
  if (transporter) {
    transporter.close();
    transporter = null;
  }
}

module.exports = { getTransporter, verifyConnection, sendOne, close, buildAttachments };
