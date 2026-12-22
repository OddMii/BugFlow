import { test as base, expect } from '@playwright/test';
import { REAL_API } from '../../playwright.real.config';

// The browser talks to the real server (and its test database) instead of the fake one.
// Every test starts from an empty database: deleting the projects deletes their incidents too.
export const test = base.extend<{ api: void }>({
  api: [
    async ({ page, request }, use) => {
      const projects: { id: string }[] = await (await request.get(`${REAL_API}/api/projects`)).json();
      for (const project of projects) await request.delete(`${REAL_API}/api/projects/${project.id}`);

      await page.route('**/api/**', async (route) => {
        const url = new URL(route.request().url());
        await route.fallback({ url: `${REAL_API}${url.pathname}${url.search}` });
      });
      await use();
    },
    { auto: true },
  ],
});

export { expect };

export const seedProject = async (
  request: import('@playwright/test').APIRequestContext,
  overrides: object = {},
) => {
  const response = await request.post(`${REAL_API}/api/projects`, {
    data: { name: 'Shop API', description: 'Orders and payments', technologies: ['React'], environments: [{ name: 'Production' }, { name: 'Staging' }], ...overrides },
  });
  expect(response.status()).toBe(201);
  return (await response.json()) as { id: string; environments: { id: string; name: string }[] };
};

export const seedIncident = async (
  request: import('@playwright/test').APIRequestContext,
  projectId: string,
  overrides: object = {},
) => {
  const response = await request.post(`${REAL_API}/api/incidents`, {
    data: { projectId, title: 'Checkout fails', description: 'The pay button does nothing', category: 'Backend', severity: 'High', ...overrides },
  });
  expect(response.status()).toBe(201);
  return (await response.json()) as { id: string; number: number };
};
