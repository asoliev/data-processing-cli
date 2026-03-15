const { createReadStream } = require('node:fs');
const { Writable } = require('node:stream');
const { pipeline } = require('node:stream/promises');
const { resolvePath } = require('../utils/pathResolver');
const { calculateFileHash, SUPPORTED_ALGORITHMS } = require('./hash');

async function readHashFromFile(filePath) {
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

  return content.trim();
}

async function runHashCompare(state, options) {
  const inputPath = resolvePath(state.cwd, options.input);
  const hashPath = resolvePath(state.cwd, options.hash);
  const algorithm = options.algorithm ?? 'sha256';

  if (!SUPPORTED_ALGORITHMS.has(algorithm)) {
    throw new Error('Unsupported hash algorithm');
  }

  const actualHash = await calculateFileHash(inputPath, algorithm);
  const expectedHash = await readHashFromFile(hashPath);

  if (actualHash.toLowerCase() === expectedHash.toLowerCase()) {
    console.log('OK');
    return;
  }

  console.log('MISMATCH');
}

module.exports = {
  runHashCompare,
};
