import type { APIRequestContext } from '@playwright/test';
import { REAL_API } from '../../playwright.real.config';
import { expect, seedProject, test } from './fixtures';

// The list refreshes every 10 seconds; the extra time is for the answer.
const LIVE = { timeout: 15_000 };

const EVENT = {
  type: 'error',
  message: 'Database connection failed',
  errorName: 'MongoNetworkError',
  stackTrace: 'MongoNetworkError: connect ECONNREFUSED\n    at connect (db.ts:12:5)',
  environment: 'Production',
  service: 'users-service',
  method: 'GET',
  endpoint: '/api/users',
  statusCode: 500,
  appVersion: '1.2.0',
};

// Creates a project with an API key and sends errors to it like an external app does.
const createTrackedProject = async (request: APIRequestContext) => {
  const project = await seedProject(request);
  const keyAnswer = await request.post(`${REAL_API}/api/api-keys`, { data: { projectId: project.id, name: 'External app' } });
  expect(keyAnswer.status()).toBe(201);
  const { key } = (await keyAnswer.json()) as { key: string };

  const sendError = async (responseTime: number) => {
    const sent = await request.post(`${REAL_API}/api/events`, { headers: { 'X-API-Key': key }, data: { ...EVENT, responseTime } });
    expect(sent.status()).toBe(201);
    return (await sent.json()) as { id: string; incidentId: string };
  };
  return { project, sendError };
};

test('groups repeated errors in one incident, counts them live, and shows each event', async ({ page, request }) => {
  test.setTimeout(60_000);
  const { project, sendError } = await createTrackedProject(request);

  // 1. The first error opens an automatic incident.
  const first = await sendError(101);
  await page.goto(`/${project.id}/incidents`);
  const cards = page.getByRole('link', { name: /BUG-\d+/ });
  await expect(cards).toHaveCount(1);
  await expect(cards).toContainText(EVENT.message);
  await expect(cards.getByText('Automatic', { exact: true })).toBeVisible();
  await expect(cards.getByText('1 occurrence', { exact: true })).toBeVisible();

  // 2. Two more of the same error. A reload would remove the mark from the window.
  await page.evaluate(() => { Object.assign(window, { errorTrackingTest: true }); });
  const second = await sendError(202);
  const third = await sendError(303);
  expect([second.incidentId, third.incidentId]).toEqual([first.incidentId, first.incidentId]);
  await expect(cards.getByText('3 occurrences', { exact: true })).toBeVisible(LIVE);
  await expect(cards).toHaveCount(1);
  expect(await page.evaluate(() => 'errorTrackingTest' in window)).toBe(true);

  // 3. The details page lists all three events.
  await cards.click();
  await expect(page).toHaveURL(`/${project.id}/incidents/${first.incidentId}`);
  await expect(page.getByText('Occurrences', { exact: true }).locator('..')).toContainText('Occurrences3Total');
  const history = page.getByRole('region', { name: 'Event History' });
  const rows = history.getByRole('button', { name: /Database connection failed/ });
  await expect(rows).toHaveCount(3);

  // 4. The oldest event opens with its own data, not the data of the latest event.
  await rows.last().click();
  await expect(history.getByText(`Event ID: ${first.id}`)).toBeVisible();
  const context = history.getByRole('region', { name: 'Error Context' });
  for (const text of [EVENT.errorName, EVENT.service, `${EVENT.method}${EVENT.endpoint}`, '500 — Internal Server Error', '101 ms', EVENT.appVersion]) {
    await expect(context).toContainText(text);
  }
});

test('manual bug reports still work in a project that also has automatic incidents', async ({ page, request }) => {
  test.setTimeout(60_000);
  const { project, sendError } = await createTrackedProject(request);
  await sendError(100);

  // Report
  await page.goto(`/${project.id}/incidents`);
  await page.getByRole('button', { name: 'Report Bug +' }).click();
  const report = page.getByRole('dialog', { name: 'Report Bug' });
  await report.getByLabel('Bug title *').fill('Checkout button not responding');
  await report.getByLabel('Description *').fill('Nothing happens after clicking Place Order.');
  await report.getByLabel('Category *').selectOption('Frontend');
  await report.getByLabel('Severity *').selectOption('High');
  await report.getByRole('button', { name: 'Submit report' }).click();
  await page.getByRole('button', { name: 'Confirm' }).click();
  const card = page.getByRole('link', { name: /BUG-002.*Checkout button not responding/ });
  await expect(card.getByText('Manual', { exact: true })).toBeVisible();
  await expect(card).not.toContainText('occurrence');

  // Details: the manual summary, and none of the automatic parts
  await card.click();
  const title = page.getByRole('heading', { name: 'Checkout button not responding' });
  await expect(title).toBeVisible();
  await expect(page.getByText('Manual', { exact: true })).toBeVisible();
  await expect(page.getByRole('region', { name: 'General information' })).toContainText('Manual report');
  await expect(page.getByText('Reported At', { exact: true })).toBeVisible();
  await expect(page.getByText('Last Updated', { exact: true })).toBeVisible();
  for (const name of ['Error Context', 'Stack Trace', 'Event History']) {
    await expect(page.getByRole('region', { name })).toHaveCount(0);
  }
  for (const label of ['Occurrences', 'First Seen', 'Last Seen']) {
    await expect(page.getByText(label, { exact: true })).toHaveCount(0);
  }

  // Edit
  await page.getByRole('button', { name: 'Edit incident' }).click();
  const edit = page.getByRole('dialog');
  await edit.getByLabel('Bug title *').fill('Checkout button is broken');
  await edit.getByRole('button', { name: /Save|Submit/ }).click();
  await page.getByRole('button', { name: 'Confirm' }).click();
  await expect(page.getByRole('heading', { name: 'Checkout button is broken' })).toBeVisible();

  // Resolve
  await page.getByRole('button', { name: 'Resolve incident' }).click();
  await page.getByLabel('Resolution note (optional)').fill('Fixed the click handler.');
  await page.getByRole('form', { name: 'Resolve incident' }).getByRole('button', { name: 'Resolve incident' }).click();
  const resolution = page.getByRole('region', { name: 'Resolution' });
  await expect(resolution).toContainText('Fixed the click handler.');
  await expect(page.getByRole('button', { name: 'Edit incident' })).toHaveCount(0);

  // Reopen by hand: the history names the user, not the system
  await page.getByRole('button', { name: 'Reopen incident' }).click();
  await expect(page.getByRole('button', { name: 'Status: open' })).toBeVisible();
  await expect(resolution).toHaveCount(0);
  const activity = page.getByRole('region', { name: 'Activity History' });
  await expect(activity.getByRole('listitem').filter({ hasText: 'Incident reopened' })).toContainText('By User');

  // Everything was saved on the server
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Checkout button is broken' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Status: open' })).toBeVisible();
  await expect(activity).toContainText('Fixed the click handler.');
});
