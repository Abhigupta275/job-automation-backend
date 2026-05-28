/**
 * utils/logger.js
 * -----------------------------------------------------------
 * Simple but production-quality logger.
 * - Color-codes console output (no external deps needed).
 * - Writes everything to a timestamped run-*.log file.
 * - Provides info / success / warn / error / debug levels.
 * -----------------------------------------------------------
 */

const fs = require('fs');
const path = require('path');

// ANSI color codes for nice terminal output
const colors = {
  reset: '\x1b[0m',
  gray: '\x1b[90m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  bold: '\x1b[1m',
};

const logsDir = path.resolve(__dirname, '..', 'logs');
if (!fs.existsSync(logsDir)) fs.mkdirSync(logsDir, { recursive: true });

// One log file per run, named with timestamp — easy to track each run
const runLogPath = path.join(
  logsDir,
  `run-${new Date().toISOString().replace(/[:.]/g, '-')}.log`
);

// Append-only stream so we never lose data on crash
const stream = fs.createWriteStream(runLogPath, { flags: 'a' });

function ts() {
  return new Date().toISOString();
}

function writeFile(level, msg) {
  stream.write(`[${ts()}] [${level}] ${msg}\n`);
}

function log(level, color, msg) {
  const line = `${colors.gray}[${ts()}]${colors.reset} ${color}[${level}]${colors.reset} ${msg}`;
  console.log(line);
  writeFile(level, stripAnsi(msg));
}

// Strip color codes when writing to file
function stripAnsi(str) {
  return String(str).replace(/\x1b\[[0-9;]*m/g, '');
}

const logger = {
  info:    (msg) => log('INFO',    colors.blue,   msg),
  success: (msg) => log('SUCCESS', colors.green,  msg),
  warn:    (msg) => log('WARN',    colors.yellow, msg),
  error:   (msg) => log('ERROR',   colors.red,    msg),
  debug:   (msg) => log('DEBUG',   colors.cyan,   msg),

  // Section banner — visually separates phases in the console
  banner: (title) => {
    const line = '═'.repeat(60);
    console.log(`\n${colors.bold}${colors.cyan}${line}\n  ${title}\n${line}${colors.reset}\n`);
    writeFile('BANNER', title);
  },

  // Progress indicator like "[3/50] Sending to ..."
  progress: (current, total, msg) => {
    const pct = Math.floor((current / total) * 100);
    log('PROGRESS', colors.cyan, `[${current}/${total}] (${pct}%) ${msg}`);
  },

  logFilePath: runLogPath,
};

module.exports = logger;
