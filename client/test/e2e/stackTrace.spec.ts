import { test, expect } from './fixtures';

const lines = [
  `Error: ${'very long message '.repeat(40)}`,
  ...Array.from({ length: 300 }, (_, i) => `    at step${i} (src/services/user.service.ts:${i + 1}:5)`),
];
const trace = lines.join('\n');

test('a long stack trace stays readable and is copied in full', async ({ page, context, api }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const incident = api.state.incidents.find((item) => item.id === 'incident-001');
  if (!incident) throw new Error('missing fixture');
  Object.assign(incident, { source: 'automatic', occurrenceCount: 1, firstSeenAt: '2026-12-26T10:00:01Z', lastSeenAt: '2026-12-26T10:00:01Z' });
  incident.latestEvent = {
    id: 'event-1', incidentId: incident.id, projectId: incident.projectId, type: 'error', message: 'Boom',
    stackTrace: trace, timestamp: '2026-12-26T10:00:00Z', receivedAt: '2026-12-26T10:00:01Z',
  };
  await page.goto('/project-001/incidents/incident-001');
  const code = page.getByLabel('Stack trace text');
  const sizes = () => code.evaluate((el) => ({
    height: el.clientHeight, fullHeight: el.scrollHeight, width: el.clientWidth, fullWidth: el.scrollWidth,
    page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    screen: window.innerHeight,
  }));

  await page.getByRole('button', { name: 'Show full stack trace (301 lines)' }).click();
  const open = await sizes();
  expect(open.fullWidth).toBeGreaterThan(open.width);
  expect(open.fullHeight).toBeGreaterThan(open.height);
  expect(open.height).toBeLessThan(open.screen);
  expect(open.page).toBe(0);

  await page.getByRole('button', { name: 'Copy stack trace' }).click();
  await expect(page.getByRole('button', { name: 'Copy stack trace' })).toHaveText('Copied');
  // Windows puts \r\n on the clipboard.
  expect((await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n')).toBe(trace);
  await page.getByRole('region', { name: 'Stack Trace' }).screenshot({ path: 'test-results/stack-trace.png' });

  await page.setViewportSize({ width: 375, height: 700 });
  expect((await sizes()).page).toBe(0);
});
