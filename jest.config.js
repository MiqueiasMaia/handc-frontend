/** @type {import('jest').Config} */
module.exports = {
  // Half the cores: the timing-sensitive suites fail under full parallel load.
  maxWorkers: '50%',
  testEnvironment: 'jsdom',
  testMatch: ['<rootDir>/test/**/*.test.{ts,tsx}'],
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  moduleNameMapper: {
    '\\.css$': 'identity-obj-proxy',
    '\\.(svg|png|webp)$': '<rootDir>/test/support/fileMock.js',
    '\\?raw$': '<rootDir>/test/support/rawMock.js',
  },
  transform: {
    // ts-jest, overriding tsconfig.json's Vite-facing "module": "ESNext" —
    // Jest runs on CommonJS, and would otherwise choke on emitted `import`/`export`.
    '^.+\\.tsx?$': ['ts-jest', { tsconfig: { module: 'commonjs', jsx: 'react-jsx' } }],
  },
};
