const { createReadStream, createWriteStream } = require('node:fs');
const fs = require('node:fs/promises');
const { createDecipheriv, scrypt } = require('node:crypto');
const { promisify } = require('node:util');
const { pipeline } = require('node:stream/promises');
const { resolvePath } = require('../utils/pathResolver');

const scryptAsync = promisify(scrypt);

async function readBufferAt(fd, length, position) {
  const buffer = Buffer.alloc(length);
  const { bytesRead } = await fd.read(buffer, 0, length, position);

  if (bytesRead !== length) {
    throw new Error('Unexpected encrypted file format');
  }

  return buffer;
}

async function runDecrypt(state, options) {
  const inputPath = resolvePath(state.cwd, options.input);
  const outputPath = resolvePath(state.cwd, options.output);

  const stats = await fs.stat(inputPath);

  if (stats.size < 44) {
    throw new Error('Encrypted file is too small');
  }

  const fd = await fs.open(inputPath, 'r');

  try {
    const header = await readBufferAt(fd, 28, 0);
    const authTag = await readBufferAt(fd, 16, stats.size - 16);
    const salt = header.subarray(0, 16);
    const iv = header.subarray(16, 28);

    const key = await scryptAsync(options.password, salt, 32);
    const decipher = createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(authTag);

    await pipeline(
      createReadStream(inputPath, { start: 28, end: stats.size - 17 }),
      decipher,
      createWriteStream(outputPath),
    );
  } finally {
    await fd.close();
  }
}

module.exports = {
  runDecrypt,
};
