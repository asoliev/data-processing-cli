function tokenize(input) {
  const tokens = [];
  const re = /"([^"\\]*(?:\\.[^"\\]*)*)"|'([^'\\]*(?:\\.[^'\\]*)*)'|(\S+)/g;
  let match;

  while ((match = re.exec(input)) !== null) {
    const token = match[1] ?? match[2] ?? match[3] ?? '';
    tokens.push(token.replace(/\\(["'\\])/g, '$1'));
  }

  return tokens;
}

function splitCommandLine(input) {
  return tokenize(input.trim());
}

function parseArgs(argTokens) {
  const options = {};
  const positionals = [];

  for (let i = 0; i < argTokens.length; i += 1) {
    const token = argTokens[i];

    if (!token.startsWith('--')) {
      positionals.push(token);
      continue;
    }

    const key = token.slice(2);

    if (!key) {
      return null;
    }

    const next = argTokens[i + 1];

    if (!next || next.startsWith('--')) {
      options[key] = true;
      continue;
    }

    options[key] = next;
    i += 1;
  }

  return { options, positionals };
}

module.exports = {
  splitCommandLine,
  parseArgs,
};
