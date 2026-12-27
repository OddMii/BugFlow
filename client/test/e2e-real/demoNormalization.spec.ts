import { spawn } from 'node:child_process';
import path from 'node:path';
import { REAL_API } from '../../playwright.real.config';
import { expect, seedProject, test } from './fixtures';

const DEMO_PORT = 5003;
const DEMO_URL = `http://localhost:${DEMO_PORT}`;

// Runs the real express-demo app. Its settings win over the values in its .env, so your own project gets no events.
const startDemo = (key: string) =>
  spawn(process.execPath, ['--import', 'tsx', 'src/server.ts'], {
    cwd: path.resolve('../examples/express-demo'),
    env: { ...process.env, PORT: String(DEMO_PORT), NODE_ENV: 'development', BUGFLOW_URL: REAL_API, BUGFLOW_API_KEY: key },
    stdio: 'inherit',
  });

test('seven demo errors are four incidents, and different ids stay together with their original messages', async ({ page, request }) => {
  const project = await seedProject(request, { environments: [{ name: 'Development' }] });
  const keyAnswer = await request.post(`${REAL_API}/api/api-keys`, { data: { projectId: project.id, name: 'Demo' } });
  const { key } = (await keyAnswer.json()) as { key: string };
  const countEvents = async () =>
    ((await (await request.get(`${REAL_API}/api/projects/${project.id}/events/stats`)).json()) as { totalEvents: number }).totalEvents;

  const demo = startDemo(key);
  try {
    await expect(async () => expect((await request.get(`${DEMO_URL}/health`)).ok()).toBe(true)).toPass({ timeout: 20_000 });

    // The demo reports in the background: wait for each event, so their order is known.
    const requests = [
      ['users/123', 404],
      ['users/456', 404],
      ['users/789', 404],
      ['orders/123', 404],
      ['database-error', 500],
      ['database-error', 500],
      ['timeout', 504],
    ] as const;
    for (const [index, [route, status]] of requests.entries()) {
      expect((await request.get(`${DEMO_URL}/api/demo/${route}`)).status()).toBe(status);
      await expect.poll(countEvents).toBe(index + 1);
    }
  } finally {
    demo.kill();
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
