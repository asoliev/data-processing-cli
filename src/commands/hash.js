const { createReadStream, createWriteStream } = require('node:fs');
const { createHash } = require('node:crypto');
const { Readable, Writable } = require('node:stream');
const { pipeline } = require('node:stream/promises');
const { resolvePath } = require('../utils/pathResolver');

const SUPPORTED_ALGORITHMS = new Set(['sha256', 'md5', 'sha512']);

async function calculateFileHash(filePath, algorithm) {
  const hash = createHash(algorithm);

  await pipeline(
    createReadStream(filePath),
    new Writable({
      write(chunk, encoding, callback) {
        hash.update(chunk);
        callback();
      },
    }),
  );

  return hash.digest('hex');
}

async function runHash(state, options) {
  const inputPath = resolvePath(state.cwd, options.input);
  const algorithm = options.algorithm ?? 'sha256';

  if (!SUPPORTED_ALGORITHMS.has(algorithm)) {
    throw new Error('Unsupported hash algorithm');
  }

  const digest = await calculateFileHash(inputPath, algorithm);
  console.log(`${algorithm}: ${digest}`);

  if (options.save) {
    const hashFilePath = `${inputPath}.${algorithm}`;
    await pipeline(Readable.from([`${digest}\n`]), createWriteStream(hashFilePath));
  }
}

module.exports = {
  SUPPORTED_ALGORITHMS,
  calculateFileHash,
  runHash,
};
