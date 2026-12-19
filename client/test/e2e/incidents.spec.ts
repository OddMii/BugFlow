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

  await form.getByRole('radio', { name: 'Staging' }).check();
  await form.getByLabel('Custom environment').fill('QA');
  await expect(form.getByRole('radio', { name: 'Staging' })).not.toBeChecked();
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
