import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { renderApp } from '../../../renderApp';
import { installFakeApi } from '../../../fakeApi';

test('the Integration tab sits between Incidents and Settings and opens its page', async () => {
  installFakeApi();
  renderApp('/project-001/incidents');
  const nav = await screen.findByRole('navigation', { name: 'Project sections' });
  const links = Array.from(nav.querySelectorAll('a')).map((a) => a.textContent);
  expect(links).toEqual(['Overview', 'Incidents', 'Integration', 'Settings']);

  userEvent.click(screen.getByRole('link', { name: 'Integration' }));
  expect(await screen.findByRole('heading', { name: 'Integration' })).toBeInTheDocument();
});

test('an unknown project shows Project not found', async () => {
  installFakeApi();
  renderApp('/nope/integration');
  expect(await screen.findByText(/not found/i)).toBeInTheDocument();
});
