const { createReadStream, createWriteStream } = require('node:fs');
const { Readable, Writable } = require('node:stream');
const { pipeline } = require('node:stream/promises');
const { resolvePath } = require('../utils/pathResolver');

function escapeCsvValue(value) {
  const text = value === null || value === undefined ? '' : String(value);

  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }

  return text;
}

async function readJsonArray(filePath) {
  let content = '';

  await pipeline(
    createReadStream(filePath, { encoding: 'utf8' }),
    new Writable({
      write(chunk, encoding, callback) {
        content += chunk;
        callback();
      },
    }),
  );

  const parsed = JSON.parse(content);

  if (!Array.isArray(parsed)) {
    throw new Error('Input JSON must be an array');
  }

  return parsed;
}

async function runJsonToCsv(state, options) {
  const inputPath = resolvePath(state.cwd, options.input);
  const outputPath = resolvePath(state.cwd, options.output);
  const rows = await readJsonArray(inputPath);

  if (rows.length === 0) {
    await pipeline(Readable.from(['']), createWriteStream(outputPath));
    return;
  }

  const headers = Object.keys(rows[0]);
  let csvContent = `${headers.join(',')}\n`;

  for (const row of rows) {
    const csvRow = headers.map((header) => escapeCsvValue(row[header])).join(',');
    csvContent += `${csvRow}\n`;
  }

  await pipeline(Readable.from([csvContent]), createWriteStream(outputPath));
}

module.exports = {
  runJsonToCsv,
};
