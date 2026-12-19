import { expect, test } from '@playwright/test';

test('a new project appears on the projects page', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'New project +' }).click();

  const form = page.getByRole('dialog', { name: 'New Project' });
  await form.getByLabel('Name *').fill('Orbit');
  await form.getByLabel('Description *').fill('Tracks satellites');
  await form.getByRole('button', { name: 'React', exact: true }).click();
  await form.getByRole('button', { name: 'Create project' }).click();

  await expect(form).toBeHidden();
  await page.getByRole('button', { name: 'Confirm' }).click();
  await expect(page.getByRole('heading', { name: 'Orbit' })).toBeVisible();
});

test('edits and deletes a project, and both survive a reload', async ({ page }) => {
  await page.goto('/');

  await page.getByRole('button', { name: 'Actions for ShopSphere' }).click();
  await page.getByRole('button', { name: 'Edit project' }).click();
  const form = page.getByRole('dialog', { name: 'Save Project' });
  await form.getByLabel('Name *').fill('MegaShop');
  await form.getByRole('button', { name: 'Save project' }).click();
  await page.getByRole('button', { name: 'Confirm' }).click();

  await page.getByRole('button', { name: 'Actions for TaskFlow' }).click();
  await page.getByRole('button', { name: 'Delete project' }).click();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm' }).click();
  await page.reload();

  await expect(page.getByRole('heading', { name: 'MegaShop' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'ShopSphere' })).toBeHidden();
  await expect(page.getByRole('heading', { name: 'TaskFlow' })).toBeHidden();
});

test('opening a project card shows its details at /<project id>', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('heading', { name: 'ShopSphere' }).click();

  await expect(page).toHaveURL(/\/project-001$/);
  await expect(page.getByRole('heading', { level: 1, name: 'ShopSphere' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Project information' })).toBeVisible();

  await page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: 'Projects' }).click();
  await expect(page.getByRole('heading', { name: 'Projects' })).toBeVisible();
});

test('edits a project from its settings page and deletes it', async ({ page }) => {
  await page.goto('/project-001');
  await page.getByRole('link', { name: 'Settings' }).click();
  await expect(page).toHaveURL(/\/project-001\/settings$/);

  await page.getByLabel('Project name').fill('ShopSphere Pro');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.getByRole('button', { name: 'Confirm' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'ShopSphere Pro' })).toBeVisible();

  await page.getByRole('button', { name: 'Delete project' }).click();
  await expect(page.getByRole('alertdialog')).toContainText('incidents will also be deleted');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('button', { name: 'Confirm' }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { name: 'ShopSphere Pro' })).toHaveCount(0);
});
