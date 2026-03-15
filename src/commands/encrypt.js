const { createReadStream, createWriteStream } = require('node:fs');
const { createCipheriv, randomBytes, scrypt } = require('node:crypto');
const { promisify } = require('node:util');
const { Readable } = require('node:stream');
const { pipeline } = require('node:stream/promises');
const { resolvePath } = require('../utils/pathResolver');

const scryptAsync = promisify(scrypt);

async function* createEncryptedStream(inputPath, password) {
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const key = await scryptAsync(password, salt, 32);
  const cipher = createCipheriv('aes-256-gcm', key, iv);

  yield Buffer.concat([salt, iv]);

  const source = createReadStream(inputPath);

  for await (const chunk of source.pipe(cipher)) {
    yield chunk;
  }

  yield cipher.getAuthTag();
}

async function runEncrypt(state, options) {
  const inputPath = resolvePath(state.cwd, options.input);
  const outputPath = resolvePath(state.cwd, options.output);

  await pipeline(
    Readable.from(createEncryptedStream(inputPath, options.password)),
    createWriteStream(outputPath),
  );
}

module.exports = {
  runEncrypt,
};
