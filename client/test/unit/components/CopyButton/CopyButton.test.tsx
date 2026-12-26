import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import CopyButton from '../../../../src/components/CopyButton/CopyButton';

const writeText = vi.fn();

beforeEach(() => {
  vi.useFakeTimers();
  writeText.mockReset();
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
});

afterEach(() => {
  vi.useRealTimers();
});

const click = () => act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Copy text' })); });

test.each([
  ['Copied', () => writeText.mockResolvedValue(undefined)],
  ['Copy failed', () => writeText.mockRejectedValue(new Error('denied'))],
])('says %s and then goes back to Copy', async (message, prepare) => {
  prepare();
  render(<CopyButton text="abc" label="Copy text" />);

  await click();
  expect(screen.getByRole('button')).toHaveTextContent(message);

  act(() => { vi.advanceTimersByTime(2000); });
  expect(screen.getByRole('button').textContent).toBe('Copy');
});

test('says Copy failed when the browser has no clipboard', async () => {
  Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
  render(<CopyButton text="abc" label="Copy text" />);

  await click();

  expect(screen.getByRole('button')).toHaveTextContent('Copy failed');
});
