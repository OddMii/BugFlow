import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import StatusDropdown from '../../../../../../src/features/incidents/component/StatusDropdown/StatusDropdown';

const renderDropdown = () => {
  const onChange = vi.fn();
  render(<StatusDropdown status="open" onChange={onChange} />);
  const trigger = screen.getByRole('button', { name: 'Status: open' });
  return { onChange, trigger };
};

test('offers only open and investigating, with the current one checked', () => {
  const { trigger } = renderDropdown();
  expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  userEvent.click(trigger);

  expect(screen.getByText('Change status')).toBeInTheDocument();
  const options = screen.getAllByRole('menuitemradio');
  expect(options.map((option) => option.textContent?.replace('✓', ''))).toEqual(['open', 'investigating']);
  expect(screen.getByRole('menuitemradio', { name: 'open' })).toBeChecked();
  expect(screen.getByRole('menuitemradio', { name: 'investigating' })).not.toBeChecked();
});

test('choosing another status reports it and closes the menu', () => {
  const { onChange, trigger } = renderDropdown();
  userEvent.click(trigger);
  userEvent.click(screen.getByRole('menuitemradio', { name: 'investigating' }));

  expect(onChange).toHaveBeenCalledWith('investigating');
  expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  expect(trigger).toHaveFocus();
});

test('choosing the current status changes nothing', () => {
  const { onChange, trigger } = renderDropdown();
  userEvent.click(trigger);
  userEvent.click(screen.getByRole('menuitemradio', { name: 'open' }));

  expect(onChange).not.toHaveBeenCalled();
  expect(screen.queryByRole('menu')).not.toBeInTheDocument();
});

test.each(['Escape', 'outside click'])('%s closes the menu', (way) => {
  const { onChange, trigger } = renderDropdown();
  userEvent.click(trigger);
  if (way === 'Escape') userEvent.keyboard('{esc}');
  else userEvent.click(document.body);

  expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  expect(onChange).not.toHaveBeenCalled();
});
