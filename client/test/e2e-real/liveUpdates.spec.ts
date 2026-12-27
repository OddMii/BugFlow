import type { Page } from '@playwright/test';
import { REAL_API } from '../../playwright.real.config';
import { expect, seedProject, test } from './fixtures';

// One poll (10 seconds for the list) and some time for the answer.
const LIVE = { timeout: 13_000 };

const MARK = 'liveUpdatesTest';
// A reload would remove this mark from the window.
const mark = (page: Page) => page.evaluate((name) => { Object.assign(window, { [name]: true }); }, MARK);
const isMarked = (page: Page) => page.evaluate((name) => name in window, MARK);

test('new errors show up in every open page without a refresh', async ({ page, context, request }) => {
  test.setTimeout(90_000);
  const project = await seedProject(request);
  const keyAnswer = await request.post(`${REAL_API}/api/api-keys`, { data: { projectId: project.id, name: 'Live' } });
  const { key } = (await keyAnswer.json()) as { key: string };
  const sendError = async (number: number) => {
    const sent = await request.post(`${REAL_API}/api/events`, {
      headers: { 'X-API-Key': key },
      data: { type: 'error', message: `Order ${number} failed`, errorName: 'OrderError', method: 'POST', endpoint: '/api/orders', statusCode: 500 },
    });
    expect(sent.status()).toBe(201);
    return ((await sent.json()) as { incidentId: string }).incidentId;
  };

  // The fixture connects only its own page to the real server; the other tabs need it too.
  await context.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    await route.fallback({ url: `${REAL_API}${url.pathname}${url.search}` });
  });
  const integration = await context.newPage();
  await page.goto(`/${project.id}/incidents`);
  await integration.goto(`/${project.id}/integration`);
  await expect(page.getByRole('button', { name: 'Report Bug +' })).toBeVisible();
  await expect(integration.getByText('Awaiting first event').first()).toBeVisible();
  await mark(page);
  await mark(integration);

  // 1. A new kind of error opens an incident.
  const incidentId = await sendError(1);
  await expect(page.getByRole('link', { name: /BUG-001/ })).toBeVisible(LIVE);
  await expect(integration.getByText('Order 1 failed')).toBeVisible(LIVE);
  await expect(integration.getByText('Connected', { exact: true }).first()).toBeVisible(LIVE);

  // 2. The same error again: the open details page counts it.
  const details = await context.newPage();
  await details.goto(`/${project.id}/incidents/${incidentId}`);
  const history = details.getByRole('region', { name: 'Event History' });
  const occurrences = details.getByText('Occurrences', { exact: true }).locator('..');
  await expect(history.getByText('Order 1 failed')).toBeVisible();
  await expect(occurrences).toContainText('1');
  await mark(details);
  await sendError(2);
  await expect(occurrences).toContainText('2', LIVE);
  await expect(history.getByText('Order 2 failed')).toBeVisible(LIVE);

  // 3. The error comes back after it was resolved: the incident opens again.
  const resolved = await request.post(`${REAL_API}/api/incidents/${incidentId}/status`, { data: { status: 'resolved' } });
  expect(resolved.status()).toBe(200);
  await expect(details.getByRole('button', { name: 'Reopen incident' })).toBeVisible(LIVE);
  await sendError(3);
  await expect(details.getByRole('button', { name: 'Status: open' })).toBeVisible(LIVE);
  await expect(occurrences).toContainText('3', LIVE);
  await expect(details.getByRole('region', { name: 'Activity History' }).getByText('By System').first()).toBeVisible();

  for (const open of [page, integration, details]) expect(await isMarked(open)).toBe(true);
});
