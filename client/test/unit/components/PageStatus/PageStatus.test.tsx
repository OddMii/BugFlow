import { render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import PageStatus from '../../../../src/components/PageStatus/PageStatus';

test('shows the skeleton, announced as loading, while loading', () => {
  render(<PageStatus isLoading onRetry={vi.fn()} skeleton={<p>placeholder</p>} />);

  expect(screen.getByRole('status')).toHaveTextContent('Loading…');
  expect(screen.getByText('placeholder')).toBeInTheDocument();
});

test('shows the plain loading text when there is no skeleton', () => {
  render(<PageStatus isLoading onRetry={vi.fn()} />);

  expect(screen.getByRole('status')).toHaveTextContent('Loading…');
});

test('shows the error and not the skeleton once loading failed', () => {
  render(<PageStatus isLoading={false} error="Cannot reach the server" onRetry={vi.fn()} skeleton={<p>placeholder</p>} />);

  expect(screen.getByRole('alert')).toHaveTextContent('Cannot reach the server');
  expect(screen.queryByText('placeholder')).not.toBeInTheDocument();
});
