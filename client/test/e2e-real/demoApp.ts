import { spawn } from 'node:child_process';
import path from 'node:path';
import type { APIRequestContext } from '@playwright/test';
import { REAL_API } from '../../playwright.real.config';
import { expect, seedProject } from './fixtures';

const DEMO_PORT = 5003;
const DEMO_URL = `http://localhost:${DEMO_PORT}`;

// Runs the real express-demo app.
const spawnDemo = (key: string) =>
  spawn(process.execPath, ['--import', 'tsx', 'src/server.ts'], {
    cwd: path.resolve('../examples/express-demo'),
    env: { ...process.env, PORT: String(DEMO_PORT), NODE_ENV: 'development', BUGFLOW_URL: REAL_API, BUGFLOW_API_KEY: key },
    stdio: 'inherit',
  });

// Creates a project with an API key and starts the demo app with it. Call `stop` at the end.
export const startDemo = async (request: APIRequestContext) => {
  const project = await seedProject(request, { environments: [{ name: 'Development' }] });
  const keyAnswer = await request.post(`${REAL_API}/api/api-keys`, { data: { projectId: project.id, name: 'Demo' } });
  expect(keyAnswer.status()).toBe(201);
  const { key } = (await keyAnswer.json()) as { key: string };
  const countEvents = async () =>
    ((await (await request.get(`${REAL_API}/api/projects/${project.id}/events/stats`)).json()) as { totalEvents: number }).totalEvents;

  const demo = spawnDemo(key);
  const stop = () => demo.kill();
  try {
    await expect(async () => expect((await request.get(`${DEMO_URL}/health`)).ok()).toBe(true)).toPass({ timeout: 20_000 });
  } catch (error) {
    stop();
    throw error;
  }

  // The demo reports in the background: wait until the event is saved, so the order of events is known.
  const trigger = async (route: string, status: number) => {
    const before = await countEvents();
    expect((await request.get(`${DEMO_URL}/api/demo/${route}`)).status()).toBe(status);
    await expect.poll(countEvents).toBe(before + 1);
  };

  return { project, trigger, stop };
};
