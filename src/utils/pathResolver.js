const path = require('node:path');

function resolvePath(currentDirectory, inputPath) {
  if (path.isAbsolute(inputPath)) {
    return path.normalize(inputPath);
  }

  return path.resolve(currentDirectory, inputPath);
}

module.exports = {
  resolvePath,
};
