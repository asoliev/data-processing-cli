const fs = require('node:fs/promises');
const path = require('node:path');
const { resolvePath } = require('./utils/pathResolver');

async function moveUp(state) {
  const root = path.parse(state.cwd).root;

  if (state.cwd === root) {
    return;
  }

  state.cwd = path.dirname(state.cwd);
}

async function changeDirectory(state, targetPath) {
  const nextPath = resolvePath(state.cwd, targetPath);
  const stats = await fs.stat(nextPath);

  if (!stats.isDirectory()) {
    throw new Error('Target path is not a directory');
  }

  state.cwd = nextPath;
}

async function listDirectory(state) {
  const entries = await fs.readdir(state.cwd, { withFileTypes: true });

  const rows = entries
    .map((entry) => ({
      name: entry.name,
      type: entry.isDirectory() ? 'folder' : 'file',
    }))
    .sort((a, b) => {
      if (a.type !== b.type) {
        return a.type === 'folder' ? -1 : 1;
      }

      return a.name.localeCompare(b.name);
    });

  for (const row of rows) {
    console.log(`${row.name}\t[${row.type}]`);
  }
}

module.exports = {
  moveUp,
  changeDirectory,
  listDirectory,
};
