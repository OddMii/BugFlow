import { expect, test } from './fixtures';

test.describe('project form validation', () => {
  test('refuses an empty form, a taken name and a bad website, and keeps what was typed', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'New project +' }).click();
    const form = page.getByRole('dialog', { name: 'New Project' });

    await form.getByRole('button', { name: 'Create project' }).click();
    await expect(form).toBeVisible();
    await expect(form.getByLabel('Name *')).toHaveAttribute('aria-invalid', 'true');
    await expect(form.getByLabel('Description *')).toHaveAttribute('aria-invalid', 'true');

    // The name check ignores case.
    await form.getByLabel('Name *').fill('shopsphere');
    await form.getByLabel('Description *').fill('Duplicate of an existing project');
    await form.getByRole('button', { name: 'React', exact: true }).click();
    await form.getByRole('button', { name: 'Create project' }).click();
    await expect(form).toBeVisible();
    await expect(form.getByLabel('Name *')).toHaveAttribute('aria-invalid', 'true');
    await expect(form.getByLabel('Description *')).toHaveValue('Duplicate of an existing project');

    await form.getByLabel('Name *').fill('Orbit');
    await form.getByLabel('Website').fill('not a url');
    await form.getByRole('button', { name: 'Create project' }).click();
    await expect(form).toBeVisible();
    await expect(form.getByLabel('Website')).toHaveAttribute('aria-invalid', 'true');

    await form.getByLabel('Website').fill('https://orbit.example.com');
    await form.getByRole('button', { name: 'Create project' }).click();
    await expect(form).toBeHidden();
  });
});

test.describe('projects list', () => {
  test('searches by name, sorts, and clears an empty search', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'ShopSphere' })).toBeVisible();

    await page.getByRole('searchbox', { name: 'Search projects' }).fill('task');
    await expect(page.getByRole('heading', { name: 'TaskFlow' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'ShopSphere' })).toHaveCount(0);

    await page.getByRole('searchbox', { name: 'Search projects' }).fill('zzzz');
    await expect(page.getByText('No projects found')).toBeVisible();
    await page.getByRole('button', { name: 'Clear filters' }).click();
    await expect(page.getByRole('heading', { name: 'ShopSphere' })).toBeVisible();

    await page.getByRole('button', { name: /^Sort projects:/ }).click();
    await page.getByRole('option', { name: 'Name: Z–A' }).click();
    const names = await page.getByRole('heading', { level: 2 }).allTextContents();
    const sorted = [...names].sort((a, b) => b.localeCompare(a, undefined, { sensitivity: 'base' }));
    expect(names).toEqual(sorted);
  });
});

test.describe('deleting a project with incidents', () => {
  test('warns how many incidents go with it and removes them from the server', async ({ page }) => {
    await page.goto('/project-001/settings');
    await page.getByRole('button', { name: 'Delete project' }).click();
    await expect(page.getByRole('alertdialog')).toContainText('2 incidents will also be deleted');

    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
    await page.getByRole('button', { name: 'Confirm' }).click();
    await expect(page).toHaveURL(/\/$/);

    // The incidents are gone too: their pages say so.
    await page.goto('/project-001/incidents');
    await expect(page.getByText(/not found/i)).toBeVisible();
  });

  test('other projects keep their incidents', async ({ page }) => {
    await page.goto('/project-001/settings');
    await page.getByRole('button', { name: 'Delete project' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
    await page.getByRole('button', { name: 'Confirm' }).click();

    await page.goto('/project-002/incidents');
    await expect(page.getByRole('link', { name: /Task list loads slowly/ })).toBeVisible();
  });
});

test.describe('bug report form validation', () => {
  test('does not submit an empty report, and shows what to fix', async ({ page }) => {
    await page.goto('/project-001/incidents');
    await page.getByRole('button', { name: 'Report Bug +' }).click();
    const form = page.getByRole('dialog', { name: 'Report Bug' });

    await form.getByRole('button', { name: 'Submit report' }).click();
    await expect(form).toBeVisible();
    await expect(form.getByLabel('Bug title *')).toHaveAttribute('aria-invalid', 'true');
    await expect(form.getByLabel('Description *')).toHaveAttribute('aria-invalid', 'true');

    await form.getByLabel('Bug title *').fill('Valid title');
    await form.getByLabel('Description *').fill('Valid description');
    await form.getByLabel('Category *').selectOption('Backend');
    await form.getByLabel('Severity *').selectOption('Low');
    await form.getByLabel('Affected URL').fill('not a url');
    await form.getByRole('button', { name: 'Submit report' }).click();
    await expect(form).toBeVisible();
    await expect(form.getByLabel('Affected URL')).toHaveAttribute('aria-invalid', 'true');

    await form.getByLabel('Affected URL').fill('');
    await form.getByRole('button', { name: 'Submit report' }).click();
    await expect(form).toBeHidden();
  });
});

test.describe('incident list filters and sorting', () => {
  test('shows the counts and filters by status', async ({ page }) => {
    await page.goto('/project-001/incidents');
    await page.getByRole('button', { name: 'Actions for BUG-001' }).click();
    await page.getByRole('menuitem', { name: 'Start investigation' }).click();

    await expect(page.getByRole('definition')).toHaveText(['2', '1', '1', '0']);

    await page.getByRole('button', { name: 'Status' }).click();
    await page.getByRole('option', { name: 'Investigating' }).click();
    await expect(page.getByText('Showing 1 incident')).toBeVisible();
    await expect(page.getByRole('link', { name: /BUG-001/ })).toBeVisible();
    await expect(page.getByRole('link', { name: /BUG-002/ })).toHaveCount(0);

  });

  test('sorts by newest and oldest', async ({ page }) => {
    await page.goto('/project-001/incidents');
    const numbers = async () => (await page.getByRole('link', { name: /BUG-\d+/ }).allTextContents()).map((t) => /BUG-\d+/.exec(t)?.[0]);

    await page.getByRole('button', { name: /^Sort by:/ }).click();
    await page.getByRole('option', { name: 'Oldest first' }).click();
    const oldest = await numbers();
    await page.getByRole('button', { name: /^Sort by:/ }).click();
    await page.getByRole('option', { name: 'Newest first' }).click();
    const newest = await numbers();

    expect(oldest).toEqual([...newest].reverse());
  });
});

test.describe('resolve and reopen details', () => {
  test('reopening clears the resolution and records the history', async ({ page }) => {
    await page.goto('/project-001/incidents');
    await page.getByRole('link', { name: /BUG-001/ }).click();

    await page.getByRole('button', { name: 'Resolve incident' }).click();
    await page.getByLabel('Resolution note (optional)').fill('Patched');
    await page.getByRole('form', { name: 'Resolve incident' }).getByRole('button', { name: 'Resolve incident' }).click();
    await expect(page.getByRole('region', { name: 'Resolution' })).toBeVisible();

    await page.getByRole('button', { name: 'Reopen incident' }).click();
    await expect(page.getByRole('region', { name: 'Resolution' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Edit incident' })).toBeVisible();

    const history = page.getByRole('region', { name: /Activity History/ });
    await expect(history).toContainText('Patched');
  });

  test('a resolved incident has a plain status badge and no status menu', async ({ page }) => {
    await page.goto('/project-001/incidents');
    await page.getByRole('link', { name: /BUG-001/ }).click();
    await page.getByRole('button', { name: 'Resolve incident' }).click();
    await page.getByRole('form', { name: 'Resolve incident' }).getByRole('button', { name: 'Resolve incident' }).click();

    await expect(page.getByRole('button', { name: /^Status:/ })).toHaveCount(0);
  });
});

test.describe('errors and missing pages', () => {
  test('an unknown incident says so and links back to the incidents', async ({ page }) => {
    await page.goto('/project-001/incidents/does-not-exist');
    await expect(page.getByText('Incident not found')).toBeVisible();
    await page.getByRole('link', { name: 'Back to incidents' }).click();
    await expect(page).toHaveURL(/\/project-001\/incidents$/);
  });

  test('an unknown project says so', async ({ page }) => {
    await page.goto('/no-such-project');
    await expect(page.getByText(/not found/i)).toBeVisible();
  });

  test('when the server cannot be reached, the page shows the error and Try again recovers', async ({ page }) => {
    let offline = true;
    await page.route('**/api/projects', async (route) => {
      if (offline) await route.abort('connectionrefused');
      else await route.fallback();
    });

    await page.goto('/');
    await expect(page.getByRole('alert')).toBeVisible();

    offline = false;
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(page.getByRole('heading', { name: 'ShopSphere' })).toBeVisible();
  });

  test('a failed save keeps the form open with what was typed, and saving again works', async ({ page }) => {
    await page.goto('/');
    let offline = false;
    await page.route('**/api/projects', async (route) => {
      if (offline && route.request().method() === 'POST') await route.abort('connectionrefused');
      else await route.fallback();
    });

    await page.getByRole('button', { name: 'New project +' }).click();
    const form = page.getByRole('dialog', { name: 'New Project' });
    await form.getByLabel('Name *').fill('Orbit');
    await form.getByLabel('Description *').fill('Tracks satellites');
    await form.getByRole('button', { name: 'React', exact: true }).click();

    offline = true;
    await form.getByRole('button', { name: 'Create project' }).click();
    const error = page.getByRole('alertdialog', { name: /Cannot reach the server/ });
    await expect(error).toBeVisible();
    await error.getByRole('button', { name: 'Close' }).click();
    await expect(form.getByLabel('Name *')).toHaveValue('Orbit');
    await expect(form.getByLabel('Description *')).toHaveValue('Tracks satellites');

    offline = false;
    await form.getByRole('button', { name: 'Create project' }).click();
    await page.getByRole('button', { name: 'Confirm' }).click();
    await expect(page.getByRole('heading', { name: 'Orbit' })).toBeVisible();
  });

  test('a failed project delete keeps the project, and deleting again works', async ({ page }) => {
    await page.goto('/');
    let offline = false;
    await page.route('**/api/projects/project-002', async (route) => {
      if (offline && route.request().method() === 'DELETE') await route.abort('connectionrefused');
      else await route.fallback();
    });

    await page.getByRole('button', { name: 'Actions for TaskFlow' }).click();
    await page.getByRole('button', { name: 'Delete project' }).click();
    offline = true;
    await page.getByRole('button', { name: 'Delete', exact: true }).click();

    const error = page.getByRole('alertdialog', { name: /Cannot reach the server/ });
    await expect(error).toBeVisible();
    await error.getByRole('button', { name: 'Close' }).click();
    await expect(page.getByRole('heading', { name: 'TaskFlow' })).toBeVisible();

    offline = false;
    await page.getByRole('button', { name: 'Actions for TaskFlow' }).click();
    await page.getByRole('button', { name: 'Delete project' }).click();
    await page.getByRole('button', { name: 'Delete', exact: true }).click();
    await page.getByRole('button', { name: 'Confirm' }).click();
    await expect(page.getByRole('heading', { name: 'TaskFlow' })).toHaveCount(0);
  });

  test('a failed incident delete offers Try again, which deletes it', async ({ page }) => {
    await page.goto('/project-001/incidents');
    await page.getByRole('link', { name: /BUG-001/ }).click();
    let offline = false;
    await page.route('**/api/incidents/*', async (route) => {
      if (offline && route.request().method() === 'DELETE') await route.abort('connectionrefused');
      else await route.fallback();
    });

    await page.getByRole('button', { name: 'Delete incident' }).click();
    offline = true;
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();

    const error = page.getByRole('alertdialog', { name: /Cannot reach the server/ });
    await expect(error.getByRole('button', { name: 'Try again' })).toBeVisible();

    offline = false;
    await error.getByRole('button', { name: 'Try again' }).click();
    await page.getByRole('button', { name: 'Confirm' }).click();
    await expect(page).toHaveURL(/\/project-001\/incidents$/);
    await expect(page.getByRole('link', { name: /BUG-001/ })).toHaveCount(0);
  });

  test('a status change refused with a conflict reloads the incident', async ({ page }) => {
    await page.goto('/project-001/incidents');
    await page.getByRole('link', { name: /BUG-001/ }).click();
    await expect(page.getByRole('button', { name: 'Status: open' })).toBeVisible();

    await page.route('**/api/incidents/*/status', (route) =>
      route.fulfill({ status: 409, contentType: 'application/json', body: JSON.stringify({ error: { code: 'CONFLICT', message: 'Not allowed' } }) }),
    );
    await page.getByRole('button', { name: /^Status:/ }).click();
    await page.getByRole('menuitemradio', { name: 'investigating' }).click();

    const error = page.getByRole('alertdialog');
    await expect(error).toBeVisible();
    await expect(error.getByRole('button', { name: 'Try again' })).toHaveCount(0);
    await error.getByRole('button', { name: 'Close' }).click();
    await expect(page.getByRole('button', { name: 'Status: open' })).toBeVisible();
  });
});
