import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import ProjectSortMenu from '../../../../../../src/features/projects/component/ProjectSortMenu/ProjectSortMenu';

test('shows the current sort and lists all options when opened', () => {
  render(<ProjectSortMenu value="updated" onChange={vi.fn()} />);

  expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  userEvent.click(screen.getByRole('button', { name: 'Sort projects: Last updated' }));

  expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
    '✓Last updated',
    'Newest first',
    'Oldest first',
    'Name: A–Z',
    'Name: Z–A',
  ]);
  expect(screen.getByRole('option', { name: 'Last updated' })).toHaveAttribute('aria-selected', 'true');
});

test('choosing an option reports it and closes the list', () => {
  const onChange = vi.fn();
  render(<ProjectSortMenu value="updated" onChange={onChange} />);

  userEvent.click(screen.getByRole('button', { name: /Sort projects/ }));
  userEvent.click(screen.getByRole('option', { name: 'Name: Z–A' }));

  expect(onChange).toHaveBeenCalledWith('name-desc');
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
});

test('Escape closes the list without changing the sort', () => {
  const onChange = vi.fn();
  render(<ProjectSortMenu value="updated" onChange={onChange} />);

  userEvent.click(screen.getByRole('button', { name: /Sort projects/ }));
  userEvent.keyboard('{esc}');

  expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  expect(onChange).not.toHaveBeenCalled();
});
