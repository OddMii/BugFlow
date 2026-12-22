import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import BugReportForm from '../../../../../../src/features/incidents/component/BugReportForm/BugReportForm';

const environments = [{ id: 'env-1', name: 'Development' }, { id: 'env-2', name: 'QA' }];
const renderForm = () => render(<BugReportForm environments={environments} onSubmit={vi.fn()} onClose={vi.fn()} />);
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

test('lists the project environments and Unknown, with the first one selected', () => {
  renderForm();

  expect(optionsOf('Environment')).toEqual(['Development', 'QA', 'Unknown / Not specified']);
  expect(screen.getByRole('combobox', { name: 'Environment' })).toHaveValue('env-1');

  userEvent.selectOptions(screen.getByRole('combobox', { name: 'Environment' }), 'Unknown / Not specified');
  expect(screen.getByRole('combobox', { name: 'Environment' })).toHaveValue('');
});

test('a project without environments offers only Unknown', () => {
  render(<BugReportForm environments={[]} onSubmit={vi.fn()} onClose={vi.fn()} />);

  expect(optionsOf('Environment')).toEqual(['Unknown / Not specified']);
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

test('submitting with invalid fields shows the errors and creates nothing', () => {
  const onSubmit = vi.fn();
  render(<BugReportForm environments={environments} onSubmit={onSubmit} onClose={vi.fn()} />);
  userEvent.type(screen.getByRole('textbox', { name: 'Affected URL' }), 'nope');

  userEvent.click(screen.getByRole('button', { name: 'Submit report' }));

  expect(onSubmit).not.toHaveBeenCalled();
  expect(screen.getByText('Title must be 2-120 characters.')).toBeInTheDocument();
  expect(screen.getByText('Description must be 2-2000 characters.')).toBeInTheDocument();
  expect(screen.getByText('Enter a full URL, for example https://example.com.')).toBeInTheDocument();
});

test('submitting valid fields passes on what was entered', () => {
  const onSubmit = vi.fn();
  render(<BugReportForm environments={environments} onSubmit={onSubmit} onClose={vi.fn()} />);
  userEvent.type(titleInput(), 'Broken button');
  userEvent.type(descriptionInput(), 'It does nothing.');
  userEvent.selectOptions(screen.getByRole('combobox', { name: 'Severity *' }), 'High');

  userEvent.click(screen.getByRole('button', { name: 'Submit report' }));

  expect(onSubmit).toHaveBeenCalledWith(
    expect.objectContaining({
      title: 'Broken button',
      description: 'It does nothing.',
      category: 'Functional',
      severity: 'High',
      environmentId: 'env-1',
    }),
  );
});

test('every severity has its own background, and the select takes the chosen one', () => {
  renderForm();
  const select = screen.getByRole('combobox', { name: 'Severity *' });

  for (const [name, background] of [['Low', '#F1F5F9'], ['Medium', '#FEF3C7'], ['High', '#FEE2E2'], ['Critical', '#FECACA']]) {
    expect(within(select).getByRole('option', { name })).toHaveStyle({ background });
  }
  expect(select).toHaveStyle({ background: '#FEF3C7' });

  userEvent.selectOptions(select, 'High');

  expect(select).toHaveStyle({ background: '#FEE2E2' });
});

test('while the report is being saved the button shows it is busy and a second click sends nothing', async () => {
  let finish: () => void = () => undefined;
  const onSubmit = vi.fn(() => new Promise<void>((resolve) => { finish = resolve; }));
  render(<BugReportForm environments={environments} onSubmit={onSubmit} onClose={vi.fn()} />);
  userEvent.type(titleInput(), 'Checkout button broken');
  userEvent.type(descriptionInput(), 'Nothing happens when I click it.');

  userEvent.click(screen.getByRole('button', { name: 'Submit report' }));
  const button = screen.getByRole('button', { name: 'Submit report' });
  expect(button).toBeDisabled();
  expect(button).toHaveAttribute('aria-busy', 'true');
  userEvent.click(button);

  await act(async () => finish());
  expect(onSubmit).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('button', { name: 'Submit report' })).toBeEnabled();
});
