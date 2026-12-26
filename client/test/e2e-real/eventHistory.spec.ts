import { REAL_API } from '../../playwright.real.config';
import { expect, seedProject, test } from './fixtures';

const TOTAL = 23;

test('every event of an incident can be reached, sorted, opened and read on its own', async ({ page, request }) => {
  const project = await seedProject(request);
  const keyAnswer = await request.post(`${REAL_API}/api/api-keys`, { data: { projectId: project.id, name: 'History' } });
  const { key } = (await keyAnswer.json()) as { key: string };

  let incidentId = '';
  // Sent one by one, so the order they were received in is known. Numbers and the stack trace do not split the incident.
  for (let number = 1; number <= TOTAL; number += 1) {
    const sent = await request.post(`${REAL_API}/api/events`, {
      headers: { 'X-API-Key': key },
      data: {
        type: 'error', message: `Order ${number} failed`, errorName: 'OrderError', method: 'POST', endpoint: '/api/orders',
        statusCode: 500, responseTime: number, stackTrace: `OrderError: order ${number}\n    at pay (orders.ts:${number}:1)`,
      },
    });
    expect(sent.status()).toBe(201);
    incidentId = ((await sent.json()) as { incidentId: string }).incidentId;
  }

  await page.goto(`/${project.id}/incidents/${incidentId}`);
  const card = page.getByRole('region', { name: 'Event History' });
  const rows = card.getByRole('list', { name: 'Events' }).getByRole('button', { name: /Order \d+ failed/ });
  const items = card.getByRole('list', { name: 'Events' }).getByRole('listitem').filter({ has: page.getByRole('button', { expanded: true }) });
  const newestFirst = Array.from({ length: TOTAL }, (_, i) => TOTAL - i);

  // Opens every row of every page and checks that it shows its own data.
  const walk = async (expected: number[]) => {
    for (let pageNumber = 1; pageNumber <= 3; pageNumber += 1) {
      await expect(card.getByText(`Page ${pageNumber} of 3`)).toBeVisible();
      const numbers = expected.slice((pageNumber - 1) * 10, pageNumber * 10);
      await expect(rows).toHaveText(numbers.map((n) => new RegExp(`Order ${n} failed.*POST /api/orders`)));
      for (const [index, n] of numbers.entries()) {
        await rows.nth(index).click();
        await expect(items).toHaveCount(1);
        await expect(items.getByText(`${n} ms`, { exact: true })).toBeVisible();
        await expect(items.getByLabel('Stack trace text')).toContainText(`orders.ts:${n}:1`);
        await rows.nth(index).click();
        await expect(items).toHaveCount(0);
      }
      if (pageNumber < 3) await card.getByRole('button', { name: 'Next' }).click();
    }
    await expect(card.getByRole('button', { name: 'Next' })).toBeDisabled();
  };

  await walk(newestFirst);
  await card.getByRole('button', { name: 'Sort events: Newest first' }).click();
  await card.getByRole('option', { name: 'Oldest first' }).click();
  await walk([...newestFirst].reverse());

  // All the way back to the first page.
  await card.getByRole('button', { name: 'Previous' }).click();
  await card.getByRole('button', { name: 'Previous' }).click();
  await expect(card.getByText('Page 1 of 3')).toBeVisible();
  await expect(card.getByRole('button', { name: 'Previous' })).toBeDisabled();
});
