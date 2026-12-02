module.exports = {
  preset: 'jest-expo',
  testMatch: ['<rootDir>/__tests__/**/*.test.ts?(x)'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '\\.glb$': '<rootDir>/__tests__/glbStub.js',
  },
  setupFiles: ['<rootDir>/__tests__/setup.ts'],
};
