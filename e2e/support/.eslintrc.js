const { join } = require('path');

// The root parserOptions.project list has no tsconfig that includes e2e/**.
module.exports = {
  parserOptions: {
    project: [join(__dirname, '..', 'tsconfig.json')],
  },
};
