import { startDemo } from './demoApp';
import { expect, test } from './fixtures';

test('seven demo errors are four incidents, and different ids stay together with their original messages', async ({ page, request }) => {
  const { project, trigger, stop } = await startDemo(request);
  try {
    const requests = [
      ['users/123', 404],
      ['users/456', 404],
      ['users/789', 404],
      ['orders/123', 404],
      ['database-error', 500],
      ['database-error', 500],
      ['timeout', 504],
    ] as const;
    for (const [route, status] of requests) await trigger(route, status);
  } finally {
    stop();
  }

  await page.goto(`/${project.id}/incidents`);
  await expect(page.getByRole('link', { name: /BUG-\d+/ })).toHaveCount(4);
  const incidents = [
    ['User :id not found', '3 occurrences'],
    ['Database connection failed', '2 occurrences'],
    ['Order :id not found', '1 occurrence'],
    ['Request timeout', '1 occurrence'],
  ];
  for (const [title, count] of incidents) {
    const card = page.getByRole('listitem').filter({ hasText: title });
    await expect(card.getByText(count, { exact: true })).toBeVisible();
    await expect(card).toContainText('Automatic');
    await expect(card).toContainText('Development');
  }
  await page.getByRole('link', { name: /User :id not found/ }).click();

  await expect(page.getByRole('heading', { name: 'User :id not found' })).toBeVisible();
  await expect(page.getByText('Occurrences', { exact: true }).locator('..')).toContainText('3');
  await expect(page.getByText('Development', { exact: true }).first()).toBeVisible();

  // Newest first, with the original messages, the route template and the status.
  const rows = page.getByRole('region', { name: 'Event History' }).getByRole('button', { name: /not found/ });
  await expect(rows).toHaveCount(3);
  for (const [index, id] of [789, 456, 123].entries()) {
    await expect(rows.nth(index)).toContainText(`User ${id} not found`);
    await expect(rows.nth(index)).toContainText('GET /api/demo/users/:id');
    await expect(rows.nth(index)).toContainText('404');
  }
});
