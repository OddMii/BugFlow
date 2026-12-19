import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { expect, test } from 'vitest';
import App from '../../../../src/App';

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );

const openForm = () => userEvent.click(screen.getByRole('button', { name: 'Report Bug +' }));

test('the Incidents tab sits between Overview and Settings and opens the incidents page', () => {
  renderAt('/project-001');

  const tabs = screen.getByRole('navigation', { name: 'Project sections' });
  expect(Array.from(tabs.querySelectorAll('a'), (link) => link.textContent)).toEqual([
    'Overview', 'Incidents', 'Settings',
  ]);
  userEvent.click(screen.getByRole('link', { name: 'Incidents' }));

  expect(screen.getByRole('heading', { name: 'Incidents' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Incidents' })).toHaveAttribute('aria-current', 'page');
});

test('Report Bug opens the side form', () => {
  renderAt('/project-001/incidents');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

  openForm();

  const dialog = screen.getByRole('dialog', { name: 'Report Bug' });
  expect(dialog).toContainElement(screen.getByRole('textbox', { name: 'Bug title *' }));
});

test('the form closes with the close button, Escape and a click outside, but not inside', () => {
  renderAt('/project-001/incidents');

  openForm();
  userEvent.click(screen.getByRole('button', { name: 'Close' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

  openForm();
  userEvent.keyboard('{esc}');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

  openForm();
  userEvent.click(screen.getByRole('dialog'));
  const overlay = screen.getByRole('dialog').parentElement;
  expect(overlay).not.toBeNull();
  if (overlay) userEvent.click(overlay);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('an unknown project id shows the not found message', () => {
  renderAt('/nope/incidents');

  expect(screen.getByText(/Project not found/)).toBeInTheDocument();
});
