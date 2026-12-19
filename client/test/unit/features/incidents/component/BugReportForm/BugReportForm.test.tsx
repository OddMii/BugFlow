import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import BugReportForm from '../../../../../../src/features/incidents/component/BugReportForm/BugReportForm';

const renderForm = () => render(<BugReportForm onClose={vi.fn()} />);
const titleInput = () => screen.getByRole('textbox', { name: 'Bug title *' });
const descriptionInput = () => screen.getByRole('textbox', { name: 'Description *' });
const optionsOf = (name: string) =>
  within(screen.getByRole('combobox', { name })).getAllByRole('option').map((option) => option.textContent);

test('lists every category and severity, with Functional and Medium selected', () => {
  renderForm();

  expect(optionsOf('Category *')).toEqual([
    'Functional', 'UI / Visual', 'Responsive', 'Logic', 'Performance', 'Frontend', 'Backend', 'Security', 'Other',
  ]);
  expect(optionsOf('Severity *')).toEqual(['Low', 'Medium', 'High', 'Critical']);
  expect(screen.getByRole('combobox', { name: 'Category *' })).toHaveValue('Functional');
  expect(screen.getByRole('combobox', { name: 'Severity *' })).toHaveValue('Medium');
});

test('another category and severity can be chosen', () => {
  renderForm();

  userEvent.selectOptions(screen.getByRole('combobox', { name: 'Category *' }), 'Security');
  userEvent.selectOptions(screen.getByRole('combobox', { name: 'Severity *' }), 'Critical');

  expect(screen.getByRole('combobox', { name: 'Category *' })).toHaveValue('Security');
  expect(screen.getByRole('combobox', { name: 'Severity *' })).toHaveValue('Critical');
});

test('shows length errors after leaving invalid fields and hides them once fixed', () => {
  renderForm();
  expect(screen.queryByText(/must be/)).not.toBeInTheDocument();

  userEvent.type(titleInput(), 'a');
  userEvent.type(descriptionInput(), 'too short');
  userEvent.tab();

  expect(screen.getByText('Title must be 2-120 characters.')).toBeInTheDocument();
  expect(screen.getByText('Description must be 10-2000 characters.')).toBeInTheDocument();
  expect(titleInput()).toHaveAttribute('aria-invalid', 'true');
  expect(descriptionInput()).toHaveAttribute('aria-invalid', 'true');

  userEvent.type(titleInput(), 'b');
  userEvent.type(descriptionInput(), '!');

  expect(screen.queryByText(/must be/)).not.toBeInTheDocument();
});

test('limits the input length and counts the description characters', () => {
  renderForm();
  expect(titleInput()).toHaveAttribute('maxlength', '120');
  expect(descriptionInput()).toHaveAttribute('maxlength', '2000');
  expect(screen.getByText('0/2000')).toBeInTheDocument();

  userEvent.type(descriptionInput(), 'hello');

  expect(screen.getByText('5/2000')).toBeInTheDocument();
});
