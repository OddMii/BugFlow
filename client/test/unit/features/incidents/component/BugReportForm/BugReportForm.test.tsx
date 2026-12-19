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
  userEvent.type(descriptionInput(), 'a');
  userEvent.tab();

  expect(screen.getByText('Title must be 2-120 characters.')).toBeInTheDocument();
  expect(screen.getByText('Description must be 2-2000 characters.')).toBeInTheDocument();
  expect(titleInput()).toHaveAttribute('aria-invalid', 'true');
  expect(descriptionInput()).toHaveAttribute('aria-invalid', 'true');

  userEvent.type(titleInput(), 'b');
  userEvent.type(descriptionInput(), '!');

  expect(screen.queryByText(/must be/)).not.toBeInTheDocument();
});

test('Development is selected, and another preset can be chosen', () => {
  renderForm();
  expect(screen.getByRole('radio', { name: 'Development' })).toBeChecked();

  userEvent.click(screen.getByRole('radio', { name: 'Production' }));

  expect(screen.getByRole('radio', { name: 'Production' })).toBeChecked();
  expect(screen.getByRole('radio', { name: 'Development' })).not.toBeChecked();
});

test('a typed environment replaces the preset until a preset is chosen again', () => {
  renderForm();
  const custom = screen.getByRole('textbox', { name: 'Custom environment' });

  userEvent.type(custom, 'QA');
  expect(custom).toHaveValue('QA');
  expect(screen.queryByRole('radio', { checked: true })).not.toBeInTheDocument();

  userEvent.click(screen.getByRole('radio', { name: 'Development' }));
  expect(custom).toHaveValue('');
  expect(screen.getByRole('radio', { name: 'Development' })).toBeChecked();
});

test('each reproduction field has its own limit and counter', () => {
  renderForm();

  for (const [name, max] of [['Steps to reproduce', 2000], ['Expected behavior', 1000], ['Actual behavior', 1000]] as const) {
    expect(screen.getByRole('textbox', { name })).toHaveAttribute('maxlength', String(max));
  }
  userEvent.type(screen.getByRole('textbox', { name: 'Actual behavior' }), 'abc');

  expect(screen.getByText('3/1000')).toBeInTheDocument();
  expect(screen.getByText('0/1000')).toBeInTheDocument();
  expect(screen.getByText('0/2000', { selector: '#bug-steps ~ div span' })).toBeInTheDocument();
});

test('checks the affected URL only when one is given', () => {
  renderForm();
  const url = screen.getByRole('textbox', { name: 'Affected URL' });
  const message = 'Enter a full URL, for example https://example.com.';

  userEvent.click(url);
  userEvent.tab();
  expect(screen.queryByText(message)).not.toBeInTheDocument();

  userEvent.type(url, 'example');
  userEvent.tab();
  expect(screen.getByText(message)).toBeInTheDocument();
  expect(url).toHaveAttribute('aria-invalid', 'true');

  userEvent.clear(url);
  userEvent.type(url, 'https://example.com/checkout');
  expect(screen.queryByText(message)).not.toBeInTheDocument();
});

test('limits the input length and counts the description characters', () => {
  renderForm();
  expect(titleInput()).toHaveAttribute('maxlength', '120');
  expect(descriptionInput()).toHaveAttribute('maxlength', '2000');
  expect(screen.getByText('0/2000', { selector: '#bug-description ~ div span' })).toBeInTheDocument();

  userEvent.type(descriptionInput(), 'hello');

  expect(screen.getByText('5/2000')).toBeInTheDocument();
});
