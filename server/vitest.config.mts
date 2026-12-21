import { defineConfig } from 'vitest/config';

// Running Vitest directly from a lowercase drive path ("c:\") makes it load twice and fail with the
// "failed to find the current suite" error, so the path is checked here and fixed in scripts/runVitest.mts.
if (/^[a-z]:/.test(process.cwd())) {
  throw new Error('Run the tests with "npm test" (not "npx vitest"): the current path starts with a lowercase drive letter.');
}

export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/unit/**/*.test.ts'],
  },
});
