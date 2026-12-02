// Jest's stand-in for Vite's `?raw` imports (a file's text as a string),
// which Jest cannot resolve. Tests that care about a text read its file
// directly.
module.exports = 'raw-file-stub';
