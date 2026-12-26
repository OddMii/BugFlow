import { expect, test } from './fixtures';

test('reports a bug and opens its details', async ({ page }) => {
  await page.goto('/project-001');
  await page.getByRole('link', { name: 'Incidents' }).click();
  await expect(page).toHaveURL(/\/project-001\/incidents$/);

  await page.getByRole('button', { name: 'Report Bug +' }).click();
  const form = page.getByRole('dialog', { name: 'Report Bug' });
  await expect(form).toBeVisible();

  await form.getByLabel('Bug title *').fill('Checkout button not responding');
  await form.getByLabel('Description *').fill('Nothing happens after clicking Place Order.');
  await form.getByLabel('Category *').selectOption('Backend');
  await form.getByLabel('Severity *').selectOption('High');
  await expect(form.getByLabel('Category *')).toHaveValue('Backend');
  await expect(form.getByLabel('Severity *')).toHaveValue('High');

  await form.getByLabel('Environment').selectOption('Unknown / Not specified');
  await expect(form.getByLabel('Environment')).toHaveValue('');
  await form.getByLabel('Steps to reproduce').fill('1. Open checkout');
  await form.getByLabel('Expected behavior').fill('The order is placed.');
  await form.getByLabel('Actual behavior').fill('Nothing happens.');
  await form.getByLabel('Affected URL').fill('https://example.com/checkout');

  await form.getByRole('button', { name: 'Submit report' }).click();
  await expect(form).toBeHidden();

  const success = page.getByRole('alertdialog', { name: /has been created successfully/ });
  await success.getByRole('button', { name: 'Confirm' }).click();
  await expect(success).toBeHidden();

  await page.getByRole('link', { name: /BUG-003.*Checkout button not responding/ }).click();
  await expect(page).toHaveURL(/\/project-001\/incidents\/incident-new-\d+$/);

  // The report must survive a reload of its own address.
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Checkout button not responding' })).toBeVisible();
  await expect(page.getByText('High severity')).toBeVisible();
  await expect(page.getByText('Nothing happens.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'https://example.com/checkout' })).toBeVisible();
});

test('an environment added in Settings appears in the bug report form', async ({ page }) => {
  await page.goto('/project-001/settings');
  await page.getByLabel('New environment name').fill('QA');
  await page.getByLabel('New environment name').press('Enter');
  await page.getByRole('button', { name: 'Delete Staging' }).click();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByRole('alertdialog', { name: /has been edited successfully/ })).toBeVisible();

  await page.goto('/project-001/incidents');
  await page.getByRole('button', { name: 'Report Bug +' }).click();

  await expect(page.getByLabel('Environment').locator('option')).toHaveText([
    'Development', 'Production', 'QA', 'Unknown / Not specified',
  ]);
});

test('unsaved settings are protected when leaving, also with the back button', async ({ page }) => {
  await page.goto('/project-001');
  await page.getByRole('link', { name: 'Settings' }).click();
  await page.getByLabel('Project name').fill('Changed');
  const warning = page.getByRole('alertdialog', { name: /Unsaved changes will be lost/ });

  await page.goBack();
  await warning.getByRole('button', { name: 'Cancel' }).click();
  await expect(page).toHaveURL(/\/project-001\/settings$/);
  await expect(page.getByLabel('Project name')).toHaveValue('Changed');

  await page.getByRole('link', { name: 'Incidents' }).click();
  await warning.getByRole('button', { name: 'OK' }).click();
  await expect(page).toHaveURL(/\/project-001\/incidents$/);
});

test('the hover area of an incident covers its whole row', async ({ page }) => {
  await page.goto('/project-001/incidents');
  const link = page.getByRole('link', { name: /BUG-001/ });
  const row = await page.getByRole('list').filter({ has: link }).boundingBox();
  const box = await link.boundingBox();

  // Only the 1px border of the list may be left around the link.
  expect(box?.width).toBeCloseTo((row?.width ?? 0) - 2, 0);
});

test('edits an incident and then deletes it', async ({ page }) => {
  await page.goto('/project-001/incidents');
  await page.getByRole('link', { name: /BUG-001/ }).click();

  await page.getByRole('button', { name: 'Edit incident' }).click();
  await page.getByLabel('Bug title *').fill('Renamed bug');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.getByRole('button', { name: 'Confirm' }).click();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Renamed bug' })).toBeVisible();

  await page.getByRole('button', { name: 'Delete incident' }).click();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm' }).click();
  await expect(page).toHaveURL(/\/project-001\/incidents$/);
  await expect(page.getByRole('link', { name: /Renamed bug/ })).toHaveCount(0);
});

test('resolves an incident with a note that survives a reload', async ({ page }) => {
  await page.goto('/project-001/incidents');
  await page.getByRole('link', { name: /BUG-001/ }).click();

  await page.getByRole('button', { name: 'Resolve incident' }).click();
  await page.getByLabel('Resolution note (optional)').fill('Fixed the incorrect API endpoint.');
  await page.getByRole('form', { name: 'Resolve incident' }).getByRole('button', { name: 'Resolve incident' }).click();
  await page.reload();

  const resolution = page.getByRole('region', { name: 'Resolution' });
  await expect(resolution.getByText('Fixed the incorrect API endpoint.')).toBeVisible();
  await expect(resolution.getByText(/^Resolved on /)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Resolve incident' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Edit incident' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Reopen incident' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Resolve incident' })).toBeVisible();
  await expect(resolution).toHaveCount(0);
});

test('a status picked in the dropdown survives a reload', async ({ page }) => {
  await page.goto('/project-001/incidents');
  await page.getByRole('link', { name: /BUG-001/ }).click();

  await page.getByRole('button', { name: /^Status:/ }).click();
  await page.getByRole('menuitemradio', { name: 'investigating' }).click();
  await page.reload();

  await expect(page.getByRole('button', { name: 'Status: investigating' })).toBeVisible();
});

test('a very long description can be expanded, a short one has no toggle', async ({ page }) => {
  await page.goto('/project-001/incidents');
  await page.getByRole('link', { name: /BUG-001/ }).click();
  const description = page.getByRole('region', { name: 'Description' });
  await expect(description.getByRole('button', { name: 'Show more' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Edit incident' }).click();
  await page.getByLabel('Description *').fill('The checkout button stops responding. '.repeat(25));
  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.getByRole('button', { name: 'Confirm' }).click();

  const text = description.locator('p');
  const collapsed = (await text.boundingBox())?.height ?? 0;
  await description.getByRole('button', { name: 'Show more' }).click();
  expect((await text.boundingBox())?.height).toBeGreaterThan(collapsed);
  await description.getByRole('button', { name: 'Show less' }).click();
  expect((await text.boundingBox())?.height).toBe(collapsed);
});

test('activity history keeps resolve notes and shows older events on demand', async ({ page }) => {
  await page.goto('/project-001/incidents');
  await page.getByRole('link', { name: /BUG-001/ }).click();
  const history = page.getByRole('region', { name: 'Activity History' });

  for (let round = 1; round <= 3; round += 1) {
    await page.getByRole('button', { name: 'Resolve incident' }).click();
    await page.getByLabel('Resolution note (optional)').fill(`Fix number ${round}`);
    await page.getByRole('form', { name: 'Resolve incident' }).getByRole('button', { name: 'Resolve incident' }).click();
    await page.getByRole('button', { name: 'Reopen incident' }).click();
  }
  await page.reload();

  await expect(history.getByRole('listitem')).toHaveCount(3);
  await history.getByRole('button', { name: 'Show more' }).click();
  await expect(history.getByRole('listitem')).toHaveCount(7);
  await expect(history.getByText('Fix number 1')).toBeVisible();
});

test('the actions and resolve card stay in the main column, and history notes show 2 lines', async ({ page }) => {
  await page.goto('/project-001/incidents');
  await page.getByRole('link', { name: /BUG-001/ }).click();
  const reproduction = page.getByRole('region', { name: 'Reproduction details' });
  await page.getByRole('button', { name: 'Resolve incident' }).click();
  const form = page.getByRole('form', { name: 'Resolve incident' });
  // Read after the click: boxes are relative to the viewport, which the click may scroll.
  const column = await reproduction.boundingBox();
  expect((await form.boundingBox())?.width).toBe(column?.width);
  const button = await page.getByRole('button', { name: 'Delete incident' }).boundingBox();
  expect(button?.y).toBeGreaterThan((column?.y ?? 0) + (column?.height ?? 0));

  await page.getByLabel('Resolution note (optional)').fill('The endpoint was wrong. '.repeat(15));
  await form.getByRole('button', { name: 'Resolve incident' }).click();

  const history = page.getByRole('region', { name: 'Activity History' });
  await expect(history.getByText(/^The endpoint was wrong/)).toHaveCSS('-webkit-line-clamp', '2');
  await expect(history.getByRole('button', { name: 'Show more' })).toBeVisible();
});

test('searches and filters the incidents of a project', async ({ page }) => {
  await page.goto('/project-001/incidents');
  const stats = page.getByRole('definition');
  await expect(stats).toHaveText(['2', '2', '0', '0']);

  await page.getByRole('searchbox', { name: 'Search incidents' }).fill('checkout');
  await expect(page.getByText('Showing 1 incident')).toBeVisible();

  await page.getByRole('button', { name: 'Severity' }).click();
  await page.getByRole('option', { name: 'Low' }).click();
  await expect(page.getByText('No incidents found')).toBeVisible();

  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.getByText('Showing 2 incidents')).toBeVisible();
});

test('the menu of a row changes the status, and is not clipped by the list', async ({ page }) => {
  await page.goto('/project-001/incidents');
  await page.getByRole('button', { name: 'Actions for BUG-001' }).click();
  // A trial click fails if something hides the last item of the menu.
  await page.getByRole('menuitem', { name: 'Delete incident' }).click({ trial: true });
  await page.getByRole('menuitem', { name: 'Start investigation' }).click();
  await page.reload();

  await expect(page.getByRole('link', { name: /BUG-001.*investigating/ })).toBeVisible();
  await expect(page).toHaveURL(/\/project-001\/incidents$/);
});

test('a long environment name is cut with an ellipsis in its filter', async ({ page }) => {
  await page.goto('/project-001/settings');
  const name = 'x'.repeat(50);
  await page.getByLabel('New environment name').fill(name);
  await page.getByLabel('New environment name').press('Enter');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.getByRole('button', { name: 'Confirm' }).click();
  await page.goto('/project-001/incidents');

  const trigger = page.getByRole('button', { name: 'Environment' });
  const height = (await trigger.boundingBox())?.height;
  await trigger.click();
  await page.getByRole('option').filter({ hasText: 'xxx' }).click();

  const selected = page.getByRole('button', { name: /^Environment:/ });
  const text = selected.getByText(/^Environment:/);
  await expect(text).toHaveCSS('text-overflow', 'ellipsis');
  expect(await text.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);
  expect((await selected.boundingBox())?.height).toBe(height);
});

test('the time of an incident sits at the right edge of its row', async ({ page }) => {
  await page.goto('/project-001/incidents');
  const link = page.getByRole('link', { name: /BUG-001/ });
  const row = await link.boundingBox();
  const time = await link.getByText(/^(Created|Updated) /).boundingBox();
  const menu = await page.getByRole('button', { name: 'Actions for BUG-001' }).boundingBox();

  expect((row?.x ?? 0) + (row?.width ?? 0) - ((time?.x ?? 0) + (time?.width ?? 0))).toBeCloseTo(16, 0);
  // The menu button must stay above the time and not cover it.
  expect((menu?.y ?? 0) + (menu?.height ?? 0)).toBeLessThanOrEqual(time?.y ?? 0);
});

test('an automatic incident shows its occurrences and time range without scrolling', async ({ page, api }) => {
  const incident = api.state.incidents[0];
  Object.assign(incident, {
    source: 'automatic',
    occurrenceCount: 48,
    firstSeenAt: '2026-12-01T09:30:00Z',
    lastSeenAt: '2026-12-02T09:30:00Z',
  });
  await page.goto(`/${incident.projectId}/incidents/${incident.id}`);

  const summary = page.getByLabel('Occurrences of this incident');
  await expect(summary).toBeInViewport({ ratio: 1 });
  await expect(summary).toContainText('48');
  await expect(summary).toContainText('Dec 1, 2026');
  await expect(summary).toContainText('Dec 2, 2026');
});
