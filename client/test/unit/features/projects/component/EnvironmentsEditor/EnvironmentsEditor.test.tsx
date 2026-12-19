import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, test } from 'vitest';
import EnvironmentsEditor from '../../../../../../src/features/projects/component/EnvironmentsEditor/EnvironmentsEditor';

const Harness = () => {
  const [environments, setEnvironments] = useState([{ id: 'env-1', name: 'Development' }]);
  const [newName, setNewName] = useState('');
  return (
    <EnvironmentsEditor
      environments={environments}
      onChange={setEnvironments}
      newName={newName}
      onNewNameChange={setNewName}
    />
  );
};

const newName = () => screen.getByRole('textbox', { name: 'New environment name' });
const addButton = () => screen.getByRole('button', { name: 'Add +' });

test('adds, renames and deletes environments', () => {
  render(<Harness />);
  expect(addButton()).toBeDisabled();

  userEvent.type(newName(), 'QA');
  userEvent.click(addButton());
  expect(screen.getByRole('textbox', { name: 'Environment 2 name' })).toHaveValue('QA');
  expect(newName()).toHaveValue('');

  userEvent.type(screen.getByRole('textbox', { name: 'Environment 2 name' }), '2');
  userEvent.click(screen.getByRole('button', { name: 'Delete Development' }));
  userEvent.click(screen.getByRole('button', { name: 'Delete' }));
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();

  expect(screen.getByRole('textbox', { name: 'Environment 1 name' })).toHaveValue('QA2');
  expect(screen.queryByRole('textbox', { name: 'Environment 2 name' })).not.toBeInTheDocument();
});

test('allows at most 5 environments', () => {
  render(<Harness />);

  for (const name of ['A', 'B', 'C', 'D']) {
    userEvent.type(newName(), name);
    userEvent.click(addButton());
  }

  expect(screen.getAllByRole('button', { name: /^Delete / })).toHaveLength(5);
  expect(newName()).toBeDisabled();
  expect(addButton()).toBeDisabled();
  expect(screen.getByText('You reached the limit of 5 environments.')).toHaveStyle({ color: 'rgb(220, 38, 38)' });
});

test.each([
  ['development', 'This environment already exists.'],
  ['Unknown', 'This name is reserved for an unknown environment.'],
  ['Unknown / Not specified', 'This name is reserved for an unknown environment.'],
])('does not add %s', (name, message) => {
  render(<Harness />);

  userEvent.type(newName(), name);

  expect(screen.getByText(message)).toBeInTheDocument();
  expect(addButton()).toBeDisabled();
});

test('deleting asks first, and Cancel keeps the environment', () => {
  render(<Harness />);

  userEvent.click(screen.getByRole('button', { name: 'Delete Development' }));
  expect(screen.getByRole('alertdialog', { name: 'Do you want to delete Development?' })).toBeInTheDocument();
  userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(screen.getByRole('textbox', { name: 'Environment 1 name' })).toHaveValue('Development');
});

test('shows an error when a name is cleared', () => {
  render(<Harness />);

  userEvent.clear(screen.getByRole('textbox', { name: 'Environment 1 name' }));

  expect(screen.getByText('Enter an environment name.')).toBeInTheDocument();
});
