import { defineConfig } from 'vitest/config';

if (/^[a-z]:/.test(process.cwd())) {
  throw new Error('Run the tests with "npm run test:integration": the current path starts with a lowercase drive letter.');
}

export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/integration/**/*.test.ts'],
    // One database shared by all files: run them one after another.
    fileParallelism: false,
    testTimeout: 15000,
    hookTimeout: 15000,
  },
});
