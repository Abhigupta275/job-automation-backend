/**
 * services/excelService.js
 * -----------------------------------------------------------
 * Reads HR contact data from Excel (.xlsx) or CSV.
 * - Auto-detects which file to read.
 * - Returns array of raw row objects keyed by column name.
 * -----------------------------------------------------------
 */

const fs = require('fs');
const path = require('path');
const xlsx = require('xlsx');
const logger = require('../utils/logger');

/**
 * Read rows from an .xlsx file.
 * Expected columns: SNo, Name, Email, Title, Company
 */
function readExcel(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Excel file not found: ${filePath}`);
  }
  const wb = xlsx.readFile(filePath, { cellDates: false });
  const firstSheetName = wb.SheetNames[0];
  if (!firstSheetName) {
    throw new Error(`Excel file "${path.basename(filePath)}" has no sheets`);
  }
  const sheet = wb.Sheets[firstSheetName];
  // `defval: ''` -> empty cells become "" instead of undefined → easier validation
  const rows = xlsx.utils.sheet_to_json(sheet, { defval: '', raw: false });
  logger.info(`Loaded ${rows.length} rows from Excel (${path.basename(filePath)} → "${firstSheetName}")`);
  return rows;
}

/**
 * Read rows from a .csv file.
 * `xlsx` library handles CSV natively, so no extra dependency needed.
 */
function readCsv(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`CSV file not found: ${filePath}`);
  }
  const wb = xlsx.readFile(filePath, { type: 'file' });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const rows = xlsx.utils.sheet_to_json(sheet, { defval: '', raw: false });
  logger.info(`Loaded ${rows.length} rows from CSV (${path.basename(filePath)})`);
  return rows;
}

/**
 * Smart loader: tries Excel first, then CSV.
 * Throws if neither exists.
 */
function loadContacts({ excelPath, csvPath }) {
  if (excelPath && fs.existsSync(excelPath)) {
    return readExcel(excelPath);
  }
  if (csvPath && fs.existsSync(csvPath)) {
    logger.warn(`Excel file not found, falling back to CSV: ${csvPath}`);
    return readCsv(csvPath);
  }
  throw new Error(
    `No contact file found. Expected one of:\n  - ${excelPath}\n  - ${csvPath}`
  );
}

module.exports = { readExcel, readCsv, loadContacts };
