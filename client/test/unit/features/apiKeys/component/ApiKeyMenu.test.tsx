import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import ApiKeyMenu from '../../../../../src/features/apiKeys/component/ApiKeyMenu/ApiKeyMenu';

test('the menu is closed until the button is clicked', () => {
  render(<ApiKeyMenu name="Prod" onRevoke={vi.fn()} />);
  expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  userEvent.click(screen.getByRole('button', { name: 'Actions for Prod' }));
  expect(screen.getByRole('menuitem', { name: 'Revoke key' })).toBeInTheDocument();
});

test('Revoke key calls onRevoke and closes the menu', () => {
  const onRevoke = vi.fn();
  render(<ApiKeyMenu name="Prod" onRevoke={onRevoke} />);
  userEvent.click(screen.getByRole('button', { name: 'Actions for Prod' }));
  userEvent.click(screen.getByRole('menuitem', { name: 'Revoke key' }));
  expect(onRevoke).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole('menu')).not.toBeInTheDocument();
});

test('Escape and a click outside close it without revoking', () => {
  const onRevoke = vi.fn();
  render(<ApiKeyMenu name="Prod" onRevoke={onRevoke} />);
  userEvent.click(screen.getByRole('button', { name: 'Actions for Prod' }));
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(screen.queryByRole('menu')).not.toBeInTheDocument();

  userEvent.click(screen.getByRole('button', { name: 'Actions for Prod' }));
  fireEvent.mouseDown(document.body);
  expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  expect(onRevoke).not.toHaveBeenCalled();
});
