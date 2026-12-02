// Jest's stand-in for asset imports (SVG, PNG, …) Vite resolves natively but
// Jest cannot parse directly — mirrors how `identity-obj-proxy` stands in for
// CSS modules in jest.config.js. Every such import resolves to this same
// string in tests; nothing renders it, so the exact value only matters for
// being a stable, truthy `src`.
module.exports = 'test-file-stub';
