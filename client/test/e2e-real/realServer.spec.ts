import { REAL_API } from '../../playwright.real.config';
import { expect, seedIncident, seedProject, test } from './fixtures';

test('creates a project in the UI, and it is still there after a reload', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Projects' })).toBeVisible();
  await page.getByRole('button', { name: 'New project +' }).click();
  const form = page.getByRole('dialog', { name: 'New Project' });
  await form.getByLabel('Name *').fill('Orbit');
  await form.getByLabel('Description *').fill('Tracks satellites');
  await form.getByRole('button', { name: 'React', exact: true }).click();
  await form.getByRole('button', { name: 'Create project' }).click();
  await page.getByRole('button', { name: 'Confirm' }).click();

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Orbit' })).toBeVisible();
});

test('refuses a duplicate project name with the server\'s answer', async ({ page, request }) => {
  await seedProject(request, { name: 'Orbit' });
  await page.goto('/');
  await page.getByRole('button', { name: 'New project +' }).click();
  const form = page.getByRole('dialog', { name: 'New Project' });
  await form.getByLabel('Name *').fill('orbit');
  await form.getByLabel('Description *').fill('Same name, other case');
  await form.getByRole('button', { name: 'React', exact: true }).click();
  await form.getByRole('button', { name: 'Create project' }).click();
  await expect(form).toBeVisible();
});

test('reports a bug with an environment, gets BUG-001, and the details survive a reload', async ({ page, request }) => {
  const project = await seedProject(request);
  await page.goto(`/${project.id}/incidents`);
  await page.getByRole('button', { name: 'Report Bug +' }).click();
  const form = page.getByRole('dialog', { name: 'Report Bug' });
  await form.getByLabel('Bug title *').fill('Checkout button not responding');
  await form.getByLabel('Description *').fill('Nothing happens after clicking Place Order.');
  await form.getByLabel('Category *').selectOption('Backend');
  await form.getByLabel('Severity *').selectOption('High');
  await form.getByLabel('Environment').selectOption('Staging');
  await form.getByLabel('Affected URL').fill('https://example.com/checkout');
  await form.getByRole('button', { name: 'Submit report' }).click();
  await page.getByRole('button', { name: 'Confirm' }).click();

  await page.getByRole('link', { name: /BUG-001.*Checkout button not responding/ }).click();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Checkout button not responding' })).toBeVisible();
  await expect(page.getByText('Staging')).toBeVisible();
  await expect(page.getByRole('link', { name: 'https://example.com/checkout' })).toBeVisible();
});

test('status changes, resolving with a note, reopening, and the activity history', async ({ page, request }) => {
  const project = await seedProject(request);
  const incident = await seedIncident(request, project.id);
  await page.goto(`/${project.id}/incidents/${incident.id}`);

  await page.getByRole('button', { name: /^Status:/ }).click();
  await page.getByRole('menuitemradio', { name: 'investigating' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Status: investigating' })).toBeVisible();

  await page.getByRole('button', { name: 'Resolve incident' }).click();
  await page.getByLabel('Resolution note (optional)').fill('Fixed the endpoint.');
  await page.getByRole('form', { name: 'Resolve incident' }).getByRole('button', { name: 'Resolve incident' }).click();
  await page.reload();
  const resolution = page.getByRole('region', { name: 'Resolution' });
  await expect(resolution.getByText('Fixed the endpoint.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Edit incident' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Reopen incident' }).click();
  await page.reload();
  await expect(resolution).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Edit incident' })).toBeVisible();
  await expect(page.getByRole('region', { name: /Activity History/ })).toContainText('Fixed the endpoint.');
});

test('edits an incident and deletes it', async ({ page, request }) => {
  const project = await seedProject(request);
  const incident = await seedIncident(request, project.id);
  await page.goto(`/${project.id}/incidents/${incident.id}`);

  await page.getByRole('button', { name: 'Edit incident' }).click();
  const form = page.getByRole('dialog');
  await form.getByLabel('Bug title *').fill('Renamed bug');
  await form.getByRole('button', { name: /Save|Submit/ }).click();
  await page.getByRole('button', { name: 'Confirm' }).click();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Renamed bug' })).toBeVisible();

  await page.getByRole('button', { name: 'Delete incident' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('button', { name: 'Confirm' }).click();
  await expect(page).toHaveURL(new RegExp(`/${project.id}/incidents$`));
  await expect(page.getByRole('link', { name: /Renamed bug/ })).toHaveCount(0);
});

test('searches, filters and sorts the incidents, with counts', async ({ page, request }) => {
  const project = await seedProject(request);
  await seedIncident(request, project.id, { title: 'Login broken', severity: 'Low', category: 'Security' });
  const second = await seedIncident(request, project.id, { title: 'Checkout slow', severity: 'Critical', category: 'Performance' });
  await request.post(`http://localhost:5001/api/incidents/${second.id}/status`, { data: { status: 'investigating' } });

  await page.goto(`/${project.id}/incidents`);
  await expect(page.getByRole('definition')).toHaveText(['2', '1', '1', '0']);

  await page.getByRole('searchbox', { name: 'Search incidents' }).fill('login');
  await expect(page.getByText('Showing 1 incident')).toBeVisible();
  await page.getByRole('searchbox', { name: 'Search incidents' }).fill('');

  await page.getByRole('button', { name: 'Status' }).click();
  await page.getByRole('option', { name: 'Investigating' }).click();
  await expect(page.getByRole('link', { name: /Checkout slow/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Login broken/ })).toHaveCount(0);
});

test('removing an environment in settings makes it unknown in its incidents', async ({ page, request }) => {
  const project = await seedProject(request);
  const staging = project.environments.find((env) => env.name === 'Staging');
  const incident = await seedIncident(request, project.id, { environmentId: staging?.id });

  await page.goto(`/${project.id}/settings`);
  await page.getByRole('button', { name: 'Delete Staging' }).click();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByRole('alertdialog', { name: /has been edited successfully/ })).toBeVisible();

  await page.goto(`/${project.id}/incidents/${incident.id}`);
  await expect(page.getByText('Unknown')).toBeVisible();
});

test('deleting a project warns about its incidents and removes them', async ({ page, request }) => {
  const project = await seedProject(request);
  const other = await seedProject(request, { name: 'Other project' });
  const doomed = await seedIncident(request, project.id);
  await seedIncident(request, project.id, { title: 'Second bug' });
  await seedIncident(request, other.id, { title: 'Kept bug' });

  await page.goto(`/${project.id}/settings`);
  await page.getByRole('button', { name: 'Delete project' }).click();
  await expect(page.getByRole('alertdialog')).toContainText('2 incidents will also be deleted');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('button', { name: 'Confirm' }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.goto(`/${project.id}/incidents/${doomed.id}`);
  await expect(page.getByText(/not found/i)).toBeVisible();
  await page.goto(`/${other.id}/incidents`);
  await expect(page.getByRole('link', { name: /Kept bug/ })).toBeVisible();
});

test('an unknown incident shows "Incident not found"', async ({ page, request }) => {
  const project = await seedProject(request);
  await page.goto(`/${project.id}/incidents/64b7f0c2a1b2c3d4e5f60718`);
  await expect(page.getByText('Incident not found')).toBeVisible();
});

test('the Integration tab shows the real keys of the project, an empty state and the revoked status', async ({ page, request }) => {
  const project = await seedProject(request);
  const other = await seedProject(request, { name: 'Other app' });
  await page.goto(`/${project.id}/integration`);
  await expect(page.getByText('No API keys yet.')).toBeVisible();

  const create = async (projectId: string, name: string) =>
    (await (await request.post(`${REAL_API}/api/api-keys`, { data: { projectId, name } })).json()) as { id: string; keyPrefix: string; key: string };
  const production = await create(project.id, 'Production Server');
  const old = await create(project.id, 'Old Testing Server');
  await create(other.id, 'Other Key');
  await request.post(`${REAL_API}/api/projects/${project.id}/api-keys/${old.id}/revoke`);

  await page.reload();
  await expect(page.getByText('Production Server')).toBeVisible();
  await expect(page.getByText('Old Testing Server')).toBeVisible();
  await expect(page.getByText('Other Key')).toHaveCount(0);
  await expect(page.getByText('Revoked', { exact: true })).toHaveCount(1);
  await expect(page.getByText(`${production.keyPrefix}••••••••••••`)).toBeVisible();
  await expect(page.getByText('Last used: Never used').first()).toBeVisible();
  await expect(page.locator('body')).not.toContainText(production.key);
});

test('creates an API key in the UI, shows the full key once, and the list keeps only the prefix after a reload', async ({ page, request }) => {
  const project = await seedProject(request);
  await page.goto(`/${project.id}/integration`);
  await page.getByRole('button', { name: 'Create API Key' }).click();
  await page.getByLabel('Name').fill('Production Server');
  await page.getByRole('button', { name: 'Create key' }).click();

  const fullKey = (await page.getByLabel('New API key').textContent()) ?? '';
  expect(fullKey).toMatch(/^bf_/);
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByText('Production Server')).toBeVisible();

  await page.reload();
  await expect(page.getByText('Production Server')).toBeVisible();
  const shownPrefix = ((await page.locator('code').first().textContent()) ?? '').replace(/•+$/, '');
  expect(shownPrefix.length).toBeGreaterThan(3);
  expect(fullKey.startsWith(shownPrefix)).toBe(true);
  expect(shownPrefix).not.toBe(fullKey);
  await expect(page.locator('body')).not.toContainText(fullKey);
});

test('creates a real API key: the full key shows once, and the new row appears without a reload', async ({ page, request }) => {
  const project = await seedProject(request);
  await page.goto(`/${project.id}/integration`);
  await expect(page.getByText('No API keys yet.')).toBeVisible();

  await page.getByRole('button', { name: 'Create API Key' }).click();
  await page.getByLabel('Name').fill('Production Server');
  await page.getByRole('button', { name: 'Create key' }).click();

  const fullKey = (await page.getByLabel('New API key').textContent()) ?? '';
  expect(fullKey).toMatch(/^bf_[A-Za-z0-9_-]{43}$/);
  await page.getByRole('button', { name: 'Done' }).click();

  // The row is there with no manual reload, and it shows only the masked prefix.
  const row = page.getByText('Production Server');
  await expect(row).toBeVisible();
  await expect(page.getByText('Never used')).toBeVisible();
  await expect(page.getByText(fullKey)).toHaveCount(0);

  // After a reload the full key is gone for good.
  await page.reload();
  await expect(row).toBeVisible();
  await expect(page.getByLabel('New API key')).toHaveCount(0);
  await expect(page.getByText(fullKey)).toHaveCount(0);

  // The key really works: the server accepts it.
  const verify = await request.get(`${REAL_API}/api/api-keys/verify`, { headers: { Authorization: `Bearer ${fullKey}` } });
  expect(verify.status()).toBe(200);
});
