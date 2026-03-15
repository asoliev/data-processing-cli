const { createReadStream } = require('node:fs');
const { parentPort, workerData } = require('node:worker_threads');

function createInitialStats() {
  return {
    total: 0,
    levels: {},
    status: {
      '2xx': 0,
      '3xx': 0,
      '4xx': 0,
      '5xx': 0,
    },
    pathCounts: {},
    responseTimeSum: 0,
  };
}

function addLineToStats(line, stats) {
  const trimmed = line.trim();

  if (!trimmed) {
    return;
  }

  const parts = trimmed.split(/\s+/);

  if (parts.length < 7) {
    return;
  }

  const level = parts[1];
  const statusCode = Number(parts[3]);
  const responseTime = Number(parts[4]);
  const requestPath = parts.slice(6).join(' ');

  if (!Number.isFinite(statusCode) || !Number.isFinite(responseTime)) {
    return;
  }

  stats.total += 1;
  stats.responseTimeSum += responseTime;
  stats.levels[level] = (stats.levels[level] ?? 0) + 1;

  const statusClass = `${Math.floor(statusCode / 100)}xx`;

  if (stats.status[statusClass] !== undefined) {
    stats.status[statusClass] += 1;
  }

  stats.pathCounts[requestPath] = (stats.pathCounts[requestPath] ?? 0) + 1;
}

async function processChunk({ inputPath, start, end }) {
  const stats = createInitialStats();

  if (start > end) {
    return stats;
  }

  let remainder = '';

  await new Promise((resolve, reject) => {
    const stream = createReadStream(inputPath, {
      start,
      end,
      encoding: 'utf8',
    });

    stream.on('data', (chunk) => {
      const text = remainder + chunk;
      const lines = text.split(/\r?\n/);
      remainder = lines.pop() ?? '';

      for (const line of lines) {
        addLineToStats(line, stats);
      }
    });

    stream.on('end', () => {
      if (remainder) {
        addLineToStats(remainder, stats);
      }

      resolve();
    });

    stream.on('error', reject);
  });

  return stats;
}

if (!parentPort) {
  throw new Error('Worker must have a parent port');
}

processChunk(workerData)
  .then((stats) => {
    parentPort.postMessage(stats);
  })
  .catch((error) => {
    throw error;
  });
