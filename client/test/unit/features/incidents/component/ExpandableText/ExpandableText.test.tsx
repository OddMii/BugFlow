import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, test, vi } from 'vitest';
import ExpandableText from '../../../../../../src/features/incidents/component/ExpandableText/ExpandableText';

// jsdom has no layout, so the heights the browser would report are faked.
const mockHeights = (scrollHeight: number, clientHeight: number) => {
  vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(scrollHeight);
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(clientHeight);
};

afterEach(() => vi.restoreAllMocks());

test('offers no toggle when the whole text is visible', () => {
  mockHeights(40, 40);
  render(<ExpandableText text="Short text" />);

  expect(screen.getByText('Short text')).toBeInTheDocument();
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
});

test('expands and collapses a clamped text', () => {
  mockHeights(200, 80);
  render(<ExpandableText text="Long text" />);

  const toggle = screen.getByRole('button', { name: 'Show more' });
  expect(toggle).toHaveAttribute('aria-expanded', 'false');

  userEvent.click(toggle);
  expect(screen.getByRole('button', { name: 'Show less' })).toHaveAttribute('aria-expanded', 'true');

  userEvent.click(toggle);
  expect(screen.getByRole('button', { name: 'Show more' })).toHaveAttribute('aria-expanded', 'false');
});

test('measures again when the text changes', () => {
  mockHeights(200, 80);
  const { rerender } = render(<ExpandableText text="Long text" />);
  expect(screen.getByRole('button', { name: 'Show more' })).toBeInTheDocument();

  mockHeights(40, 40);
  rerender(<ExpandableText text="Short text" />);
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
});
