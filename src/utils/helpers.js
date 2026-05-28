/**
 * utils/helpers.js
 * -----------------------------------------------------------
 * Small reusable helpers used across services.
 * -----------------------------------------------------------
 */

const fs = require('fs');
const path = require('path');

/**
 * Promise-based delay for throttling between emails.
 * @param {number} ms — milliseconds to wait
 */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Checks whether a file exists at the given path.
 */
function fileExists(filePath) {
  try {
    return fs.existsSync(filePath) && fs.statSync(filePath).isFile();
  } catch {
    return false;
  }
}

/**
 * Safely read a JSON log file. Returns [] if missing or corrupt.
 */
function readJsonLog(filePath) {
  try {
    if (!fs.existsSync(filePath)) return [];
    const raw = fs.readFileSync(filePath, 'utf-8');
    if (!raw.trim()) return [];
    return JSON.parse(raw);
  } catch (err) {
    // Corrupt log? Don't crash — start fresh.
    return [];
  }
}

/**
 * Persist data to JSON log. Atomic-ish: write to tmp, then rename.
 */
function writeJsonLog(filePath, data) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  const tmp = filePath + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmp, filePath);
}

/**
 * Append one entry to a JSON log file (de-duplicated by `email`).
 */
function appendJsonLog(filePath, entry) {
  const log = readJsonLog(filePath);
  // De-dupe by email — keep the latest entry
  const filtered = log.filter((e) => e.email !== entry.email);
  filtered.push(entry);
  writeJsonLog(filePath, filtered);
}

/**
 * Format a date as YYYY-MM-DD (for daily-limit checking).
 */
function todayString() {
  return new Date().toISOString().slice(0, 10);
}

module.exports = {
  sleep,
  fileExists,
  readJsonLog,
  writeJsonLog,
  appendJsonLog,
  todayString,
};
