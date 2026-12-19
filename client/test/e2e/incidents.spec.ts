import { expect, test } from '@playwright/test';

test('opens and closes the bug report form from the Incidents tab', async ({ page }) => {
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

  // Saving is not built yet: Enter must leave the form and its text in place.
  await form.getByLabel('Bug title *').press('Enter');
  await expect(form.getByLabel('Bug title *')).toHaveValue('Checkout button not responding');

  await form.getByRole('button', { name: 'Close' }).click();
  await expect(form).toBeHidden();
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
