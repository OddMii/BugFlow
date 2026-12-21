import { realpathSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

// A lowercase "c:\" path makes Vitest load twice, so it is fixed here, before Vitest starts.
const root = realpathSync.native(process.cwd());
process.chdir(root);

import(pathToFileURL(join(root, 'node_modules/vitest/vitest.mjs')).href);
