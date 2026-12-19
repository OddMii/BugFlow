import { expect, test } from '@playwright/test';

test('opens and closes the bug report form from the Incidents tab', async ({ page }) => {
  await page.goto('/project-001');
  await page.getByRole('link', { name: 'Incidents' }).click();
  await expect(page).toHaveURL(/\/project-001\/incidents$/);

  await page.getByRole('button', { name: 'Report Bug +' }).click();
  const form = page.getByRole('dialog', { name: 'Report Bug' });
  await expect(form).toBeVisible();

  await form.getByRole('button', { name: 'Close' }).click();
  await expect(form).toBeHidden();
});
