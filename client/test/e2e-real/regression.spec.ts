import type { APIRequestContext, Page } from '@playwright/test';
import { REAL_API } from '../../playwright.real.config';
import { startDemo } from './demoApp';
import { expect, test } from './fixtures';

// One poll of the details page (5 seconds) and some time for the answer.
const LIVE = { timeout: 10_000 };
const NOTE = 'Fixed database connection configuration.';

interface StoredIncident {
  id: string;
  number: number;
  status: string;
  occurrenceCount: number;
  firstSeenAt: string;
  lastSeenAt: string;
  resolvedAt?: string;
  latestEventId: string;
  fingerprint: string;
  statusHistory: object[];
}

const listIncidents = async (request: APIRequestContext, projectId: string) =>
  (await (await request.get(`${REAL_API}/api/incidents?projectId=${projectId}`)).json()) as StoredIncident[];

const onlyIncident = async (request: APIRequestContext, projectId: string) => {
  const [incident, ...others] = await listIncidents(request, projectId);
  expect(others).toEqual([]);
  if (!incident) throw new Error('The project has no incident');
  return incident;
};

const startInvestigation = async (page: Page) => {
  await page.getByRole('button', { name: 'Status: open' }).click();
  await page.getByRole('menuitemradio', { name: 'investigating' }).click();
  await expect(page.getByRole('button', { name: 'Status: investigating' })).toBeVisible();
};

test('a resolved error that comes back reopens its incident, and the open page shows it without a refresh', async ({ page, request }) => {
  test.setTimeout(90_000);
  const { project, trigger, stop } = await startDemo(request);
  try {
    // 1. The error opens an incident.
    await trigger('database-error', 500);
    await page.goto(`/${project.id}/incidents`);
    await page.getByRole('link', { name: /Database connection failed/ }).click();
    const occurrences = page.getByText('Occurrences', { exact: true }).locator('..');
    const activity = page.getByRole('region', { name: 'Activity History' });
    const resolution = page.getByRole('region', { name: 'Resolution' });
    await expect(page.getByRole('button', { name: 'Status: open' })).toBeVisible();
    await expect(occurrences).toContainText('Occurrences1Total');

    // 2. The developer investigates.
    await startInvestigation(page);

    // 3. The developer resolves it with a note.
    await page.getByRole('button', { name: 'Resolve incident' }).click();
    await page.getByLabel('Resolution note (optional)').fill(NOTE);
    await page.getByRole('form', { name: 'Resolve incident' }).getByRole('button', { name: 'Resolve incident' }).click();
    await expect(resolution).toContainText(NOTE);
    const before = await onlyIncident(request, project.id);
    expect(before).toMatchObject({ status: 'resolved', occurrenceCount: 1, resolutionNote: NOTE, resolvedAt: expect.any(String) });

    // 4. The same error again. A reload would remove the mark from the window.
    await page.evaluate(() => { Object.assign(window, { regressionTest: true }); });
    await trigger('database-error', 500);

    // 5. The open page shows the regression by itself.
    await expect(page.getByRole('button', { name: 'Status: open' })).toBeVisible(LIVE);
    await expect(occurrences).toContainText('Occurrences2Total');
    await expect(resolution).toHaveCount(0);
    const reopened = activity.getByRole('listitem').filter({ hasText: 'Incident reopened' });
    await expect(reopened).toContainText('By System');
    await expect(reopened).toContainText('Resolved → Open');
    await expect(reopened).toContainText('A new matching error was received.');
    // The note of the earlier fix is still in the history.
    await expect(activity.getByRole('listitem').filter({ hasText: 'Incident resolved' })).toContainText(NOTE);
    await expect(page.getByRole('region', { name: 'Event History' }).getByRole('button', { name: /Database connection failed/ })).toHaveCount(2, LIVE);
    expect(await page.evaluate(() => 'regressionTest' in window)).toBe(true);

    // The saved incident: the same one, with only the expected fields changed.
    const after = await onlyIncident(request, project.id);
    expect(after).toMatchObject({
      id: before.id,
      number: before.number,
      fingerprint: before.fingerprint,
      firstSeenAt: before.firstSeenAt,
      status: 'open',
      occurrenceCount: 2,
    });
    expect(after).not.toHaveProperty('resolvedAt');
    expect(after).not.toHaveProperty('resolutionNote');
    expect(after.latestEventId).not.toBe(before.latestEventId);
    expect(Date.parse(after.lastSeenAt)).toBeGreaterThan(Date.parse(before.resolvedAt ?? ''));
    expect(after.statusHistory).toEqual([
      ...before.statusHistory,
      expect.objectContaining({ previousStatus: 'resolved', newStatus: 'open', triggeredBy: 'system' }),
    ]);
  } finally {
    stop();
  }
});

test('the same error does not change the status of an open or investigating incident', async ({ page, request }) => {
  test.setTimeout(90_000);
  const { project, trigger, stop } = await startDemo(request);
  try {
    await trigger('database-error', 500);
    await trigger('database-error', 500);
    const open = await onlyIncident(request, project.id);
    expect(open).toMatchObject({ status: 'open', occurrenceCount: 2 });

    await page.goto(`/${project.id}/incidents/${open.id}`);
    await startInvestigation(page);
    const investigating = await onlyIncident(request, project.id);
    await trigger('database-error', 500);

    // The new count proves that the page was refreshed, so the status is the current one.
    await expect(page.getByText('Occurrences', { exact: true }).locator('..')).toContainText('Occurrences3Total', LIVE);
    await expect(page.getByRole('button', { name: 'Status: investigating' })).toBeVisible();
    expect(await onlyIncident(request, project.id)).toMatchObject({
      status: 'investigating',
      occurrenceCount: 3,
      statusHistory: investigating.statusHistory,
    });
  } finally {
    stop();
  }
});
