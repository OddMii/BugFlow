import { defineConfig } from 'vitest/config';

// A lowercase "c:\" path makes Vitest load twice; it is checked here and fixed in scripts/runVitest.mts.
if (/^[a-z]:/.test(process.cwd())) {
  throw new Error('Run the tests with "npm test" (not "npx vitest"): the current path starts with a lowercase drive letter.');
}

export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/unit/**/*.test.ts'],
  },
});
