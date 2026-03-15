const fs = require('node:fs/promises');
const { createWriteStream } = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { Worker } = require('node:worker_threads');
const { Readable } = require('node:stream');
const { pipeline } = require('node:stream/promises');
const { resolvePath } = require('../utils/pathResolver');

async function moveToLineEnd(fd, position, fileSize) {
  if (position >= fileSize - 1) {
    return fileSize - 1;
  }

  let cursor = position + 1;
  const buffer = Buffer.alloc(64 * 1024);

  while (cursor < fileSize) {
    const bytesToRead = Math.min(buffer.length, fileSize - cursor);
    const { bytesRead } = await fd.read(buffer, 0, bytesToRead, cursor);

    if (bytesRead === 0) {
      break;
    }

    const newlineIndex = buffer.subarray(0, bytesRead).indexOf(0x0a);

    if (newlineIndex !== -1) {
      return cursor + newlineIndex;
    }

    cursor += bytesRead;
  }

  return fileSize - 1;
}

async function splitIntoChunks(filePath, workerCount) {
  const fd = await fs.open(filePath, 'r');

  try {
    const stats = await fd.stat();
    const fileSize = stats.size;

    if (fileSize === 0) {
      return Array.from({ length: workerCount }, () => ({ start: 1, end: 0 }));
    }

    const chunks = [];
    let start = 0;

    for (let i = 0; i < workerCount; i += 1) {
      if (start >= fileSize) {
        chunks.push({ start: 1, end: 0 });
        continue;
      }

      if (i === workerCount - 1) {
        chunks.push({ start, end: fileSize - 1 });
        break;
      }

      const approximateEnd = Math.floor(((i + 1) * fileSize) / workerCount) - 1;
      const baseEnd = Math.max(start, approximateEnd);
      const adjustedEnd = await moveToLineEnd(fd, baseEnd, fileSize);

      chunks.push({ start, end: adjustedEnd });
      start = adjustedEnd + 1;
    }

    while (chunks.length < workerCount) {
      chunks.push({ start: 1, end: 0 });
    }

    return chunks;
  } finally {
    await fd.close();
  }
}

function runWorker(inputPath, range) {
  return new Promise((resolve, reject) => {
    const workerPath = path.resolve(__dirname, '../workers/logWorker.js');
    const worker = new Worker(workerPath, {
      workerData: {
        inputPath,
        start: range.start,
        end: range.end,
      },
    });

    worker.once('message', (message) => {
      resolve(message);
    });

    worker.once('error', reject);

    worker.once('exit', (code) => {
      if (code !== 0) {
        reject(new Error(`Worker stopped with exit code ${code}`));
      }
    });
  });
}

function mergeStats(partials) {
  const merged = {
    total: 0,
    levels: {},
    status: {
      '2xx': 0,
      '3xx': 0,
      '4xx': 0,
      '5xx': 0,
    },
    topPaths: [],
    avgResponseTimeMs: 0,
  };

  const pathMap = new Map();
  let responseTimeSum = 0;

  for (const partial of partials) {
    merged.total += partial.total;
    responseTimeSum += partial.responseTimeSum;

    for (const [level, count] of Object.entries(partial.levels)) {
      merged.levels[level] = (merged.levels[level] ?? 0) + count;
    }

    for (const statusClass of Object.keys(merged.status)) {
      merged.status[statusClass] += partial.status[statusClass] ?? 0;
    }

    for (const [requestPath, count] of Object.entries(partial.pathCounts)) {
      pathMap.set(requestPath, (pathMap.get(requestPath) ?? 0) + count);
    }
  }

  merged.avgResponseTimeMs = merged.total === 0
    ? 0
    : Number((responseTimeSum / merged.total).toFixed(2));

  merged.topPaths = [...pathMap.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 10)
    .map(([requestPath, count]) => ({
      path: requestPath,
      count,
    }));

  return merged;
}

async function runLogStats(state, options) {
  const inputPath = resolvePath(state.cwd, options.input);
  const outputPath = resolvePath(state.cwd, options.output);
  const workerCount = Math.max(1, os.cpus().length);

  await fs.stat(inputPath);

  const chunks = await splitIntoChunks(inputPath, workerCount);
  const partials = await Promise.all(chunks.map((range) => runWorker(inputPath, range)));
  const result = mergeStats(partials);

  await pipeline(
    Readable.from([`${JSON.stringify(result, null, 2)}\n`]),
    createWriteStream(outputPath),
  );
}

module.exports = {
  runLogStats,
};
