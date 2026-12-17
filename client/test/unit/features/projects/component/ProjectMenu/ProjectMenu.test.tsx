import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import ProjectMenu from '../../../../../../src/features/projects/component/ProjectMenu/ProjectMenu';

const renderMenu = () => {
  const onEdit = vi.fn();
  const onDelete = vi.fn();
  render(<ProjectMenu projectName="Orbit" onEdit={onEdit} onDelete={onDelete} />);
  return { onEdit, onDelete };
};

const openMenu = () => userEvent.click(screen.getByRole('button', { name: 'Actions for Orbit' }));

test.each([
  ['Edit project', 'onEdit'],
  ['Delete project', 'onDelete'],
] as const)('%s calls its action and closes the menu', (label, action) => {
  const handlers = renderMenu();

  openMenu();
  userEvent.click(screen.getByRole('button', { name: label }));

  expect(handlers[action]).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole('button', { name: label })).not.toBeInTheDocument();
});

test('closes on Escape and on an outside click', () => {
  renderMenu();

  openMenu();
  userEvent.keyboard('{esc}');
  expect(screen.queryByRole('button', { name: 'Edit project' })).not.toBeInTheDocument();

  openMenu();
  userEvent.click(document.body);
  expect(screen.queryByRole('button', { name: 'Edit project' })).not.toBeInTheDocument();
});
