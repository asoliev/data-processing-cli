const { moveUp, changeDirectory, listDirectory } = require('./navigation');
const { splitCommandLine, parseArgs } = require('./utils/argParser');
const { runCsvToJson } = require('./commands/csvToJson');
const { runJsonToCsv } = require('./commands/jsonToCsv');
const { runCount } = require('./commands/count');
const { runHash } = require('./commands/hash');
const { runHashCompare } = require('./commands/hashCompare');
const { runEncrypt } = require('./commands/encrypt');
const { runDecrypt } = require('./commands/decrypt');
const { runLogStats } = require('./commands/logStats');

function printInvalidInput() {
  console.log('Invalid input');
}

function printOperationFailed() {
  console.log('Operation failed');
}

function hasOnlyAllowedOptions(options, allowed) {
  return Object.keys(options).every((key) => allowed.includes(key));
}

async function handleCommand(rawLine, state) {
  const line = rawLine.trim();

  if (!line) {
    printInvalidInput();
    return { success: false, exit: false };
  }

  if (line === '.exit') {
    return { success: false, exit: true };
  }

  const tokens = splitCommandLine(line);

  if (tokens.length === 0) {
    printInvalidInput();
    return { success: false, exit: false };
  }

  const command = tokens[0];
  const parsed = parseArgs(tokens.slice(1));

  if (!parsed) {
    printInvalidInput();
    return { success: false, exit: false };
  }

  const { options, positionals } = parsed;

  try {
    switch (command) {
      case 'up': {
        if (positionals.length > 0 || Object.keys(options).length > 0) {
          printInvalidInput();
          return { success: false, exit: false };
        }

        await moveUp(state);
        return { success: true, exit: false };
      }

      case 'cd': {
        if (positionals.length !== 1 || Object.keys(options).length > 0) {
          printInvalidInput();
          return { success: false, exit: false };
        }

        await changeDirectory(state, positionals[0]);
        return { success: true, exit: false };
      }

      case 'ls': {
        if (positionals.length > 0 || Object.keys(options).length > 0) {
          printInvalidInput();
          return { success: false, exit: false };
        }

        await listDirectory(state);
        return { success: true, exit: false };
      }

      case 'csv-to-json': {
        if (!hasOnlyAllowedOptions(options, ['input', 'output']) || positionals.length > 0) {
          printInvalidInput();
          return { success: false, exit: false };
        }

        if (typeof options.input !== 'string' || typeof options.output !== 'string') {
          printInvalidInput();
          return { success: false, exit: false };
        }

        await runCsvToJson(state, options);
        return { success: true, exit: false };
      }

      case 'json-to-csv': {
        if (!hasOnlyAllowedOptions(options, ['input', 'output']) || positionals.length > 0) {
          printInvalidInput();
          return { success: false, exit: false };
        }

        if (typeof options.input !== 'string' || typeof options.output !== 'string') {
          printInvalidInput();
          return { success: false, exit: false };
        }

        await runJsonToCsv(state, options);
        return { success: true, exit: false };
      }

      case 'count': {
        if (!hasOnlyAllowedOptions(options, ['input']) || positionals.length > 0) {
          printInvalidInput();
          return { success: false, exit: false };
        }

        if (typeof options.input !== 'string') {
          printInvalidInput();
          return { success: false, exit: false };
        }

        await runCount(state, options);
        return { success: true, exit: false };
      }

      case 'hash': {
        if (!hasOnlyAllowedOptions(options, ['input', 'algorithm', 'save']) || positionals.length > 0) {
          printInvalidInput();
          return { success: false, exit: false };
        }

        if (typeof options.input !== 'string') {
          printInvalidInput();
          return { success: false, exit: false };
        }

        if (options.algorithm !== undefined && typeof options.algorithm !== 'string') {
          printInvalidInput();
          return { success: false, exit: false };
        }

        if (options.save !== undefined && options.save !== true) {
          printInvalidInput();
          return { success: false, exit: false };
        }

        await runHash(state, options);
        return { success: true, exit: false };
      }

      case 'hash-compare': {
        if (!hasOnlyAllowedOptions(options, ['input', 'hash', 'algorithm']) || positionals.length > 0) {
          printInvalidInput();
          return { success: false, exit: false };
        }

        if (typeof options.input !== 'string' || typeof options.hash !== 'string') {
          printInvalidInput();
          return { success: false, exit: false };
        }

        if (options.algorithm !== undefined && typeof options.algorithm !== 'string') {
          printInvalidInput();
          return { success: false, exit: false };
        }

        await runHashCompare(state, options);
        return { success: true, exit: false };
      }

      case 'encrypt': {
        if (!hasOnlyAllowedOptions(options, ['input', 'output', 'password']) || positionals.length > 0) {
          printInvalidInput();
          return { success: false, exit: false };
        }

        if (typeof options.input !== 'string' || typeof options.output !== 'string' || typeof options.password !== 'string') {
          printInvalidInput();
          return { success: false, exit: false };
        }

        await runEncrypt(state, options);
        return { success: true, exit: false };
      }

      case 'decrypt': {
        if (!hasOnlyAllowedOptions(options, ['input', 'output', 'password']) || positionals.length > 0) {
          printInvalidInput();
          return { success: false, exit: false };
        }

        if (typeof options.input !== 'string' || typeof options.output !== 'string' || typeof options.password !== 'string') {
          printInvalidInput();
          return { success: false, exit: false };
        }

        await runDecrypt(state, options);
        return { success: true, exit: false };
      }

      case 'log-stats': {
        if (!hasOnlyAllowedOptions(options, ['input', 'output']) || positionals.length > 0) {
          printInvalidInput();
          return { success: false, exit: false };
        }

        if (typeof options.input !== 'string' || typeof options.output !== 'string') {
          printInvalidInput();
          return { success: false, exit: false };
        }

        await runLogStats(state, options);
        return { success: true, exit: false };
      }

      default:
        printInvalidInput();
        return { success: false, exit: false };
    }
  } catch {
    printOperationFailed();
    return { success: false, exit: false };
  }
}

module.exports = {
  handleCommand,
};
