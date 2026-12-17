import { defineConfig } from 'vitest/config';

// Running Vitest directly from a lowercase drive path ("c:\") makes it load twice and fail with the
if (/^[a-z]:/.test(process.cwd())) {
  throw new Error('Run the tests with "npm test" (not "npx vitest"): the current path starts with a lowercase drive letter.');
}

export default defineConfig({
  test: {
    environment: 'jsdom',
    include: ['test/unit/**/*.test.{ts,tsx}'],
    setupFiles: './test/setupTests.ts',
  },
});
