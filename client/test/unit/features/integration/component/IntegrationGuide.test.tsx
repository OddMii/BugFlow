import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import IntegrationGuide from '../../../../../src/features/integration/component/IntegrationGuide/IntegrationGuide';

const BASE = 'http://localhost:5000';

test('shows the steps, the .env lines and the event endpoint', () => {
  render(<IntegrationGuide baseUrl={BASE} />);
  expect(screen.getByRole('heading', { name: 'Integration Guide' })).toBeInTheDocument();
  expect(screen.getAllByRole('listitem')).toHaveLength(4);
  expect(screen.getByText(`${BASE}/api/events`)).toBeInTheDocument();
  expect(document.body.textContent).toContain(BASE);
});

test('starts on Node.js and each tab switches the example', () => {
  render(<IntegrationGuide baseUrl={BASE} />);
  const tabs = screen.getAllByRole('tab');
  expect(tabs.map((tab) => tab.textContent)).toEqual(['Node.js', 'cURL', 'Python']);
  expect(screen.getByRole('tab', { name: 'Node.js' })).toHaveAttribute('aria-selected', 'true');

  const nodeText = document.body.textContent;
  userEvent.click(screen.getByRole('tab', { name: 'cURL' }));
  expect(screen.getByRole('tab', { name: 'cURL' })).toHaveAttribute('aria-selected', 'true');
  expect(screen.getByRole('tab', { name: 'Node.js' })).toHaveAttribute('aria-selected', 'false');
  expect(document.body.textContent).not.toBe(nodeText);
  expect(document.body.textContent).toMatch(/curl/);
});

test('uses the address it is given, never a real key', () => {
  render(<IntegrationGuide baseUrl="https://bugflow.example.com" />);
  expect(screen.getByText('https://bugflow.example.com/api/events')).toBeInTheDocument();
  expect(document.body.textContent).toContain('your_api_key_here');
  expect(document.body.textContent).not.toMatch(/bf_[A-Za-z0-9_-]{20,}/);
});
