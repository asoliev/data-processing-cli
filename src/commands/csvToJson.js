const { createReadStream, createWriteStream } = require('node:fs');
const { Transform } = require('node:stream');
const { pipeline } = require('node:stream/promises');
const { resolvePath } = require('../utils/pathResolver');

function parseCsvLine(line) {
  return line.split(',');
}

class CsvToJsonTransform extends Transform {
  constructor() {
    super();
    this.buffer = '';
    this.headers = null;
    this.opened = false;
    this.firstRow = true;
  }

  ensureOpened() {
    if (!this.opened) {
      this.push('[');
      this.opened = true;
    }
  }

  processLine(line) {
    if (line.length === 0) {
      return;
    }

    if (!this.headers) {
      this.headers = parseCsvLine(line);
      this.ensureOpened();
      return;
    }

    this.ensureOpened();

    const values = parseCsvLine(line);
    const row = {};

    for (let i = 0; i < this.headers.length; i += 1) {
      row[this.headers[i]] = values[i] ?? '';
    }

    const serialized = JSON.stringify(row);

    if (this.firstRow) {
      this.push(serialized);
      this.firstRow = false;
      return;
    }

    this.push(`,${serialized}`);
  }

  _transform(chunk, encoding, callback) {
    try {
      const data = this.buffer + chunk.toString('utf8');
      const lines = data.split(/\r?\n/);
      this.buffer = lines.pop() ?? '';

      for (const line of lines) {
        this.processLine(line);
      }

      callback();
    } catch (error) {
      callback(error);
    }
  }

  _flush(callback) {
    try {
      if (this.buffer.length > 0) {
        this.processLine(this.buffer);
      }

      this.ensureOpened();
      this.push(']');
      callback();
    } catch (error) {
      callback(error);
    }
  }
}

async function runCsvToJson(state, options) {
  const inputPath = resolvePath(state.cwd, options.input);
  const outputPath = resolvePath(state.cwd, options.output);

  await pipeline(
    createReadStream(inputPath),
    new CsvToJsonTransform(),
    createWriteStream(outputPath),
  );
}

module.exports = {
  runCsvToJson,
};
