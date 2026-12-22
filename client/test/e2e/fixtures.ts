import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test as base } from '@playwright/test';
import { createFakeServer } from '../fakeServer';
import type { Incident } from '../../src/features/incidents/types/incident.types';
import type { Project } from '../../src/pages/types/project.types';

const readFixture = <T>(name: string): T => JSON.parse(readFileSync(join(__dirname, '..', 'fixtures', name), 'utf8'));

// Every test gets a fresh in-memory copy of the API behind the browser, so the flows run without a server or a database.
// The copy keeps its data for the whole test, so a reload shows what was saved, as the real server would.
export const test = base.extend<{ api: ReturnType<typeof createFakeServer> }>({
  api: [
    async ({ page }, use) => {
      const server = createFakeServer({
        projects: readFixture<Project[]>('projects.json'),
        incidents: readFixture<Incident[]>('incidents.json'),
      });
      await page.route('**/api/**', async (route) => {
        const request = route.request();
        const data = request.postData();
        const answer = server.handle(request.method(), new URL(request.url()), data ? JSON.parse(data) : {});
        await route.fulfill({
          status: answer.status,
          contentType: 'application/json',
          body: answer.body === undefined ? '' : JSON.stringify(answer.body),
        });
      });
      await use(server);
    },
    { auto: true },
  ],
});

export { expect } from '@playwright/test';
