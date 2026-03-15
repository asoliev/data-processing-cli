const { createReadStream } = require('node:fs');
const { Writable } = require('node:stream');
const { pipeline } = require('node:stream/promises');
const { resolvePath } = require('../utils/pathResolver');

function isWhitespace(char) {
  return /\s/.test(char);
}

async function runCount(state, options) {
  const inputPath = resolvePath(state.cwd, options.input);

  let lines = 0;
  let words = 0;
  let characters = 0;
  let inWord = false;
  let hasData = false;
  let lastChar = '';

  await pipeline(
    createReadStream(inputPath, { encoding: 'utf8' }),
    new Writable({
      write(chunk, encoding, callback) {
        const text = typeof chunk === 'string' ? chunk : chunk.toString('utf8');

        for (const char of text) {
          hasData = true;
          characters += 1;

          if (char === '\n') {
            lines += 1;
          }

          if (isWhitespace(char)) {
            if (inWord) {
              words += 1;
              inWord = false;
            }
          } else {
            inWord = true;
          }

          lastChar = char;
        }

        callback();
      },
    }),
  );

  if (inWord) {
    words += 1;
  }

  if (hasData && lastChar !== '\n') {
    lines += 1;
  }

  console.log(`Lines: ${lines}`);
  console.log(`Words: ${words}`);
  console.log(`Characters: ${characters}`);
}

module.exports = {
  runCount,
};
