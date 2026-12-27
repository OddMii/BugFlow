import { test, expect } from './fixtures';

test('a developer goes through the events of an incident page by page', async ({ page, api }) => {
  const incident = api.state.incidents.find((item) => item.id === 'incident-001');
  if (!incident) throw new Error('missing fixture');
  Object.assign(incident, { source: 'automatic', occurrenceCount: 48, firstSeenAt: '2026-12-26T10:00:00Z', lastSeenAt: '2026-12-26T10:47:00Z' });
  api.state.incidentEvents = Array.from({ length: 48 }, (_, i) => {
    const receivedAt = `2026-12-26T10:${String(i).padStart(2, '0')}:00.000Z`;
    return {
      id: `event-${i + 1}`, incidentId: incident.id, projectId: incident.projectId, type: 'error', message: 'Database connection failed',
      method: 'GET', endpoint: '/api/users', statusCode: 500, service: `service-${i + 1}`,
      errorName: 'MongoNetworkError', environment: 'Production', responseTime: 1237, appVersion: '1.2.0',
      stackTrace: `MongoNetworkError: Database connection failed\n    at connectDB (${'src/config/'.repeat(20)}database.ts:24:11)`, timestamp: receivedAt, receivedAt,
    };
  });
  await page.goto('/project-001/incidents/incident-001');
  const card = page.getByRole('region', { name: 'Event History' });
  await expect(card.getByText('Showing 1–10 of 48 events')).toBeVisible();
  await card.getByRole('button', { name: /Database connection failed/ }).first().hover();
  await card.screenshot({ path: 'test-results/event-history.png' });

  await card.getByRole('button', { name: 'Next' }).click();
  await expect(card.getByText('Page 2 of 5')).toBeVisible();
  await card.getByRole('button', { name: /Database connection failed/ }).first().click();
  await expect(card.getByText('service-38', { exact: true })).toBeVisible();
  await card.screenshot({ path: 'test-results/event-history-open.png' });

  await card.getByRole('button', { name: 'Sort events: Newest first' }).click();
  await card.getByRole('option', { name: 'Oldest first' }).click();
  await expect(card.getByText('Page 1 of 5')).toBeVisible();

  await page.setViewportSize({ width: 375, height: 700 });
  await card.getByRole('button', { name: /Database connection failed/ }).first().click();
  await card.screenshot({ path: 'test-results/event-history-narrow.png' });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
});
