import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import CodeSnippet from '../../../../src/components/CodeSnippet/CodeSnippet';

test('shows the code with its title and copies it', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  render(<CodeSnippet title="Example" language="typescript" code="const a = 1;" />);

  expect(screen.getByLabelText('Example').textContent).toBe('const a = 1;');
  userEvent.click(screen.getByRole('button', { name: 'Copy Example' }));
  await waitFor(() => expect(writeText).toHaveBeenCalledWith('const a = 1;'));
  expect(await screen.findByText('Copied')).toBeInTheDocument();
});

test('the copy button can be hidden', () => {
  render(<CodeSnippet code="x" showCopyButton={false} />);
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
  expect(screen.getByLabelText('Code').textContent).toBe('x');
});
