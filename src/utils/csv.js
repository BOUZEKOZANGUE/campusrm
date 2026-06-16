'use strict';

/**
 * Converts an array of records into a CSV string.
 * @param {object[]} rows - Source records.
 * @param {{label: string, value: string|((row: object) => *)}[]} columns
 * @returns {string}
 */
function toCSV(rows, columns) {
  const escape = (value) => {
    const str = value === null || value === undefined ? '' : String(value);
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const header = columns.map((c) => escape(c.label)).join(',');
  const lines = rows.map((row) =>
    columns
      .map((c) => escape(typeof c.value === 'function' ? c.value(row) : row[c.value]))
      .join(',')
  );

  return [header, ...lines].join('\n');
}

module.exports = { toCSV };
