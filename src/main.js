const os = require('node:os');
const readline = require('node:readline');
const { handleCommand } = require('./repl');

const state = {
  cwd: os.homedir(),
};

let exiting = false;
let commandQueue = Promise.resolve();

function printCurrentDirectory() {
  console.log(`You are currently in ${state.cwd}`);
}

function exitApplication(rl) {
  if (exiting) {
    return;
  }

  exiting = true;
  console.log('Thank you for using Data Processing CLI!');
  rl.close();
}

console.log('Welcome to Data Processing CLI!');
printCurrentDirectory();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  prompt: '> ',
});

rl.on('line', async (line) => {
  commandQueue = commandQueue.then(async () => {
    if (exiting) {
      return;
    }

    const result = await handleCommand(line, state);

    if (result.exit) {
      exitApplication(rl);
      return;
    }

    if (result.success) {
      printCurrentDirectory();
    }

    if (!exiting && !rl.closed) {
      rl.prompt();
    }
  });
});

rl.on('close', async () => {
  await commandQueue;

  if (!exiting) {
    console.log('Thank you for using Data Processing CLI!');
    exiting = true;
  }
});

process.on('SIGINT', () => {
  exitApplication(rl);
});

rl.prompt();
