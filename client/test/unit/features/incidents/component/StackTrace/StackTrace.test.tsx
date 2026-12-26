import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import StackTrace from '../../../../../../src/features/incidents/component/StackTrace/StackTrace';

const lines = [
  'MongoNetworkError: Database connection failed',
  '    at connectDB (src/config/database.ts:24:11)',
  '',
  '    at getUsers (src/services/user.service.ts:18:5)',
  '    at getUsersController (src/controllers/user.controller.ts:12:3)',
  '    at Layer.handleRequest (node_modules/router/lib/layer.js:152:17)',
  '    at next (node_modules/router/lib/route.js:157:13)',
];
const trace = lines.join('\n');
const getCode = () => screen.getByLabelText('Stack trace text');

test('keeps spaces and line breaks of a short trace, with no toggle', () => {
  const short = lines.slice(0, 4).join('\n');
  render(<StackTrace stackTrace={short} />);

  expect(getCode().textContent).toBe(`${short}\n`);
  expect(screen.queryByRole('button', { name: /show/i })).not.toBeInTheDocument();
});

test('shows the first 5 lines of a long trace and toggles the rest', () => {
  render(<StackTrace stackTrace={trace} />);
  expect(getCode().textContent).toBe(`${lines.slice(0, 5).join('\n')}\n`);

  userEvent.click(screen.getByRole('button', { name: 'Show full stack trace (7 lines)' }));
  expect(getCode().textContent).toBe(`${trace}\n`);

  userEvent.click(screen.getByRole('button', { name: 'Show less' }));
  expect(getCode().textContent).not.toContain('at next');
});

test('handles Windows line breaks and ignores ones at the end', () => {
  render(<StackTrace stackTrace={'Error: Boom\r\n    at run (a.js:1:1)\r\n\r\n'} />);

  expect(getCode().textContent).toBe('Error: Boom\n    at run (a.js:1:1)\n');
});

test('copies the full text while collapsed', () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.assign(navigator, { clipboard: { writeText } });
  render(<StackTrace stackTrace={trace} />);

  userEvent.click(screen.getByRole('button', { name: 'Copy stack trace' }));

  expect(writeText).toHaveBeenCalledWith(trace);
});

test('shows HTML from the external app as plain text', () => {
  const html = '<img src=x onerror="alert(1)">';
  const { container } = render(<StackTrace stackTrace={html} />);

  expect(getCode()).toHaveTextContent(html);
  expect(container.querySelector('img')).toBeNull();
});

test.each([undefined, '', '  \n '])('shows the empty state for %j', (stackTrace) => {
  render(<StackTrace stackTrace={stackTrace} />);

  expect(screen.getByText('No stack trace available')).toBeInTheDocument();
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
});

test('says it belongs to the latest event only when asked to', () => {
  const { rerender } = render(<StackTrace stackTrace="Error: Boom" />);
  expect(screen.queryByText('Latest event')).not.toBeInTheDocument();

  rerender(<StackTrace stackTrace="Error: Boom" isLatest />);
  expect(screen.getByText('Latest event')).toBeInTheDocument();
});
