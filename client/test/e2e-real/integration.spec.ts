import { REAL_API } from '../../playwright.real.config';
import { isIncidentDetails, isIncidentEventsResponse } from '../../src/features/incidents/utils/isIncidentList';
import { expect, seedProject, test } from './fixtures';

const sendEvent = (request: import('@playwright/test').APIRequestContext, key: string, data: object) =>
  request.post(`${REAL_API}/api/events`, { headers: { 'X-API-Key': key }, data });

// Creates a key through the UI and returns the full key shown once.
const createKeyInUi = async (page: import('@playwright/test').Page, name: string) => {
  await page.getByRole('button', { name: 'Create API Key' }).click();
  await page.getByLabel('Name').fill(name);
  await page.getByRole('button', { name: 'Create key' }).click();
  const key = (await page.getByLabel('New API key').textContent()) ?? '';
  await page.getByRole('button', { name: 'Done' }).click();
  return key;
};

test('full flow: create a key, send an event, see it, revoke the key, and it is refused', async ({ page, request }) => {
  const project = await seedProject(request, { name: 'Orbit' });
  await page.goto(`/${project.id}/integration`);
  await expect(page.getByText('No API keys yet.')).toBeVisible();
  await expect(page.getByText('Offline').first()).toBeVisible();

  const key = await createKeyInUi(page, 'Production Server');
  expect(key).toMatch(/^bf_/);
  await expect(page.getByText('Production Server')).toBeVisible();
  await expect(page.getByText('Active', { exact: true })).toBeVisible();
  await expect(page.getByText('Awaiting first event').first()).toBeVisible();
  // The list never shows the full key again.
  await page.reload();
  await expect(page.getByText('Production Server')).toBeVisible();
  expect(await page.content()).not.toContain(key);

  const sent = await sendEvent(request, key, { type: 'error', message: 'Payment failed', environment: 'production', service: 'checkout' });
  expect(sent.status()).toBe(201);
  expect(await sent.json()).toMatchObject({ status: 'received' });

  // The open page asks again every 5 seconds.
  await expect(page.getByText('Payment failed')).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText('production · Just now')).toBeVisible();
  await expect(page.getByRole('link', { name: 'BUG-001' })).toBeVisible();
  await expect(page.getByText('Connected').first()).toBeVisible();
  await page.reload();
  await expect(page.getByText('Last used: Never used')).toHaveCount(0);

  await page.getByRole('button', { name: 'Actions for Production Server' }).click();
  await page.getByRole('menuitem', { name: 'Revoke key' }).click();
  await page.getByRole('button', { name: 'Revoke key' }).click();
  await expect(page.getByText('Revoked', { exact: true })).toBeVisible();
  await expect(page.getByText('Offline').first()).toBeVisible();

  expect((await sendEvent(request, key, { type: 'error', message: 'After revoke' })).status()).toBe(401);
  await page.reload();
  await expect(page.getByText('Payment failed')).toBeVisible();
  await expect(page.getByText('After revoke')).toHaveCount(0);
});

test('a click on a recent event opens its own incident, and Show more stays on the page', async ({ page, request }) => {
  const project = await seedProject(request, { name: 'Orbit' });
  const keyAnswer = await request.post(`${REAL_API}/api/api-keys`, { data: { projectId: project.id, name: 'Server' } });
  const { key } = (await keyAnswer.json()) as { key: string };
  const paid = await sendEvent(request, key, { type: 'error', message: 'Payment failed' });
  const { incidentId } = (await paid.json()) as { incidentId: string };
  expect((await sendEvent(request, key, { type: 'error', message: `Long ${'text '.repeat(200)}` })).status()).toBe(201);

  await page.goto(`/${project.id}/integration`);
  await page.getByRole('button', { name: 'Show more' }).click();
  await expect(page.getByRole('button', { name: 'Show less' })).toBeVisible();
  await expect(page).toHaveURL(`/${project.id}/integration`);

  // A click on the far end of the row works too, not only on the text.
  const row = page.getByRole('listitem').filter({ hasText: 'Payment failed' });
  const box = await row.boundingBox();
  if (!box) throw new Error('The event row is not visible');
  await row.click({ position: { x: box.width - 5, y: box.height / 2 } });
  await expect(page).toHaveURL(`/${project.id}/incidents/${incidentId}`);
  await expect(page.getByRole('heading', { name: 'Payment failed' })).toBeVisible();
});

test('events of one project never show in another project', async ({ page, request }) => {
  const first = await seedProject(request, { name: 'Orbit' });
  const second = await seedProject(request, { name: 'Comet' });
  await page.goto(`/${first.id}/integration`);
  const key = await createKeyInUi(page, 'Orbit key');
  expect((await sendEvent(request, key, { type: 'error', message: 'Orbit only' })).status()).toBe(201);

  await page.goto(`/${second.id}/integration`);
  await expect(page.getByText('No events yet', { exact: false }).first()).toBeVisible();
  await expect(page.getByText('Orbit only')).toHaveCount(0);
  await expect(page.getByText('Orbit key')).toHaveCount(0);
});

test('a bad key name shows an error and the server refuses a bad event', async ({ page, request }) => {
  const project = await seedProject(request, { name: 'Orbit' });
  await page.goto(`/${project.id}/integration`);
  await page.getByRole('button', { name: 'Create API Key' }).click();
  await page.getByLabel('Name').fill('a');
  await page.getByRole('button', { name: 'Create key' }).click();
  await expect(page.getByRole('alert')).toContainText('at least 2');
  await page.getByRole('button', { name: 'Cancel' }).click();

  expect((await sendEvent(request, 'bf_wrong', { type: 'error', message: 'x' })).status()).toBe(401);
  await page.getByRole('button', { name: 'Create API Key' }).click();
  await page.getByLabel('Name').fill('Valid key');
  await page.getByRole('button', { name: 'Create key' }).click();
  const key = (await page.getByLabel('New API key').textContent()) ?? '';
  expect((await sendEvent(request, key, { type: 'warning', message: 'x' })).status()).toBe(400);
});

test('deleting the project removes its keys and events from the server', async ({ page, request }) => {
  const project = await seedProject(request, { name: 'Orbit' });
  await page.goto(`/${project.id}/integration`);
  const key = await createKeyInUi(page, 'Temp key');
  expect((await sendEvent(request, key, { type: 'error', message: 'bye' })).status()).toBe(201);

  expect((await request.delete(`${REAL_API}/api/projects/${project.id}`)).status()).toBe(204);
  expect((await sendEvent(request, key, { type: 'error', message: 'again' })).status()).toBe(401);
  expect((await request.get(`${REAL_API}/api/projects/${project.id}/events`)).status()).toBe(404);
});

// The real answers must pass the same checks the app uses.
test('the client can read the details and the events of an automatic incident', async ({ page, request }) => {
  const project = await seedProject(request, { name: 'Orbit' });
  await page.goto(`/${project.id}/integration`);
  const key = await createKeyInUi(page, 'Orbit key');
  const event = {
    type: 'error', message: 'Database connection failed', errorName: 'Error', stackTrace: 'Error: at connect',
    environment: 'Production', service: 'users', endpoint: '/api/users', method: 'GET', statusCode: 500,
    responseTime: 120, appVersion: '1.2.0',
  };
  const { incidentId } = await (await sendEvent(request, key, event)).json();

  const details: unknown = await (await request.get(`${REAL_API}/api/incidents/${incidentId}`)).json();
  const events: unknown = await (await request.get(`${REAL_API}/api/incidents/${incidentId}/events`)).json();

  expect(isIncidentDetails(details)).toBe(true);
  expect(details).toMatchObject({ occurrenceCount: 1, latestEvent: event });
  expect(isIncidentEventsResponse(events)).toBe(true);
  expect(events).toMatchObject({ data: [event], pagination: { total: 1 } });
});

test('the incidents list shows the source, occurrences and last seen time of an automatic incident', async ({ page, request }) => {
  const project = await seedProject(request, { name: 'Orbit' });
  await page.goto(`/${project.id}/integration`);
  const key = await createKeyInUi(page, 'Orbit key');
  const event = { type: 'error', message: 'Database connection failed', statusCode: 500 };
  await sendEvent(request, key, event);
  await sendEvent(request, key, event);

  await page.goto(`/${project.id}/incidents`);
  const row = page.getByRole('link', { name: /BUG-001/ });
  await expect(row.getByText('Automatic', { exact: true })).toBeVisible();
  await expect(row.getByText('2 occurrences')).toBeVisible();
  await expect(row.getByText(/^Last seen /)).toBeVisible();
});
