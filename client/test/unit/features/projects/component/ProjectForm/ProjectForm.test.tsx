import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import type { Project, ProjectDraft } from '../../../../../../src/pages/types/project.types';
import ProjectForm from '../../../../../../src/features/projects/component/ProjectForm/ProjectForm';

const renderForm = (existingNames: string[] = []) => {
  const onClose = vi.fn();
  const onSave = vi.fn(async () => true);
  render(<ProjectForm onClose={onClose} existingNames={existingNames} onSave={onSave} />);
  return { onClose, onSave };
};

const submit = () => userEvent.click(screen.getByRole('button', { name: 'Create project' }));

test('creates a project with trimmed values and closes', async () => {
  const { onClose, onSave } = renderForm();

  userEvent.type(screen.getByLabelText('Name *'), '  Orbit  ');
  userEvent.type(screen.getByLabelText('Description *'), 'Tracks satellites');
  userEvent.click(screen.getByRole('button', { name: 'React' }));
  submit();

  await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  expect(onSave).toHaveBeenCalledTimes(1);
  expect(onSave).toHaveBeenCalledWith(
    expect.objectContaining({ name: 'Orbit', description: 'Tracks satellites', technologies: ['React'] }),
  );
  // The server gives the id, the dates and the environments.
  expect(onSave.mock.calls[0]).not.toContainEqual(expect.objectContaining({ id: expect.anything() }));
});

test('stays open with its input when the project was not saved', async () => {
  const onClose = vi.fn();
  const onSave = vi.fn(async () => false);
  render(<ProjectForm onClose={onClose} existingNames={[]} onSave={onSave} />);

  userEvent.type(screen.getByLabelText('Name *'), 'Orbit');
  userEvent.type(screen.getByLabelText('Description *'), 'Tracks satellites');
  userEvent.click(screen.getByRole('button', { name: 'React' }));
  submit();

  await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Create project' })).toBeEnabled());
  expect(onClose).not.toHaveBeenCalled();
  expect(screen.getByLabelText('Name *')).toHaveValue('Orbit');
});

test('a double click sends the project only once', async () => {
  const { onClose, onSave } = renderForm();

  userEvent.type(screen.getByLabelText('Name *'), 'Orbit');
  userEvent.type(screen.getByLabelText('Description *'), 'Tracks satellites');
  userEvent.click(screen.getByRole('button', { name: 'React' }));
  userEvent.dblClick(screen.getByRole('button', { name: 'Create project' }));

  await waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(onSave).toHaveBeenCalledTimes(1);
});

test('shows the required field errors and does not create a project', () => {
  const { onClose, onSave } = renderForm();

  submit();

  expect(screen.getByText('Name must be 2-50 characters.')).toBeInTheDocument();
  expect(screen.getByText('Description must be 2-200 characters.')).toBeInTheDocument();
  expect(screen.getByText('Choose at least one technology.')).toBeInTheDocument();
  expect(onSave).not.toHaveBeenCalled();
  expect(onClose).not.toHaveBeenCalled();
});

test('reports a duplicate name regardless of case', () => {
  renderForm(['ShopSphere']);

  userEvent.type(screen.getByLabelText('Name *'), 'shopsphere');

  expect(screen.getByText('A project with this name already exists.')).toBeInTheDocument();
});

const existing: Project = {
  id: 'project-1',
  name: 'Orbit',
  icon: 'globe',
  description: 'Tracks satellites',
  technologies: ['React'],
  environments: [],
  websiteUrl: 'https://orbit.example.com',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const renderEditForm = () => {
  const onSave = vi.fn(async (_draft: ProjectDraft) => true);
  render(<ProjectForm project={existing} onClose={vi.fn()} existingNames={[]} onSave={onSave} />);
  return { onSave };
};

test('opens an existing project with all of its details', () => {
  renderEditForm();

  expect(screen.getByRole('dialog', { name: 'Save Project' })).toBeInTheDocument();
  expect(screen.getByLabelText('Name *')).toHaveValue('Orbit');
  expect(screen.getByLabelText('Description *')).toHaveValue('Tracks satellites');
  expect(screen.getByLabelText('Website URL')).toHaveValue('https://orbit.example.com');
  expect(screen.getByRole('button', { name: 'globe' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('button', { name: 'React' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.queryByRole('button', { name: 'Create project' })).not.toBeInTheDocument();
});

test('saves the changed details', async () => {
  const { onSave } = renderEditForm();

  userEvent.clear(screen.getByLabelText('Name *'));
  userEvent.type(screen.getByLabelText('Name *'), 'Comet');
  userEvent.click(screen.getByRole('button', { name: 'Save project' }));

  await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
  expect(onSave).toHaveBeenCalledWith({
    name: 'Comet',
    icon: 'globe',
    description: 'Tracks satellites',
    technologies: ['React'],
    websiteUrl: 'https://orbit.example.com',
  });
});

test('keeps the full text of a long custom technology available as a tooltip', () => {
  renderForm();
  const longName = '1'.repeat(120);

  userEvent.type(screen.getByLabelText('Technologies *'), `${longName}{enter}`);

  expect(screen.getByTitle(longName)).toHaveTextContent(longName);
  expect(screen.getByRole('button', { name: `Remove ${longName}` })).toBeInTheDocument();
});
