import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { renderApp } from '../renderApp';
import { installFakeApi, seedProjects } from '../fakeApi';
import type { Project } from '../../src/pages/types/project.types';

// Opens the app with a (fake) server behind it and waits until the first data has arrived.
const renderAt = async (path: string, projects = seedProjects()) => {
  installFakeApi({ projects });
  renderApp(path);
  await waitFor(() => expect(screen.queryByText('Loading…')).not.toBeInTheDocument());
};

test('shows the projects page at the root path', async () => {
  await renderAt('/');

  expect(screen.getByRole('heading', { name: 'Projects' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'ShopSphere' })).toBeInTheDocument();
});

test('shows the project details page at /<project id> with the same header', async () => {
  await renderAt('/project-001');

  expect(screen.getByAltText('BugFlow Icon')).toBeInTheDocument();
  expect(screen.getByRole('heading', { level: 1, name: 'ShopSphere' })).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Projects' })).not.toBeInTheDocument();
});

test('the breadcrumb links back to the projects page and names the project', async () => {
  await renderAt('/project-001');

  const breadcrumb = screen.getByRole('navigation', { name: 'Breadcrumb' });
  expect(within(breadcrumb).getByText('ShopSphere')).toHaveAttribute('aria-current', 'page');

  userEvent.click(within(breadcrumb).getByRole('link', { name: 'Projects' }));

  expect(await screen.findByRole('heading', { name: 'Projects' })).toBeInTheDocument();
});

test('the tabs offer Overview, Incidents, Integration and Settings', async () => {
  await renderAt('/project-001');

  const tabs = screen.getByRole('navigation', { name: 'Project sections' });
  expect(within(tabs).getByRole('link', { name: 'Overview' })).toHaveAttribute('aria-current', 'page');
  expect(within(tabs).getByRole('link', { name: 'Settings' })).not.toHaveAttribute('aria-current');
  expect(within(tabs).getByRole('link', { name: 'Incidents' })).not.toHaveAttribute('aria-current');
  expect(within(tabs).getByRole('link', { name: 'Integration' })).not.toHaveAttribute('aria-current');
});

test('the Settings tab opens /<project id>/settings', async () => {
  await renderAt('/project-001');

  userEvent.click(screen.getByRole('link', { name: 'Settings' }));

  expect(await screen.findByRole('region', { name: 'Settings' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('aria-current', 'page');
  expect(screen.getByRole('link', { name: 'Overview' })).not.toHaveAttribute('aria-current');
});

test('the overview shows every project detail', async () => {
  await renderAt('/project-001');

  const info = screen.getByRole('region', { name: 'Project information' });
  expect(within(info).getByText('An e-commerce platform for browsing products and managing online orders.')).toBeInTheDocument();
  ['React', 'TypeScript', 'Node.js', 'MongoDB'].forEach((technology) => {
    expect(within(info).getByText(technology)).toBeInTheDocument();
  });
  const website = within(info).getByRole('link', { name: 'shopsphere.example.com' });
  expect(website).toHaveAttribute('href', 'https://shopsphere.example.com/');
  expect(website).toHaveAttribute('target', '_blank');
  expect(website).toHaveAttribute('rel', 'noopener noreferrer');

  expect(screen.getByText('Last updated')).toBeInTheDocument();
  expect(screen.getByText('Created at')).toBeInTheDocument();
  expect(screen.getByText('Dec 1, 2026')).toBeInTheDocument();
});

test('a project without a website shows no website field', async () => {
  const plain: Project = {
    id: 'p-1',
    name: 'Plain',
    description: 'No site',
    technologies: ['Go'],
    environments: [],
    createdAt: '2026-12-01T12:00:00Z',
    updatedAt: '2026-12-01T12:00:00Z',
  };
  await renderAt('/p-1', [plain]);

  expect(screen.getByRole('heading', { level: 1, name: 'Plain' })).toBeInTheDocument();
  expect(screen.queryByText('Website')).not.toBeInTheDocument();
});

test('an unknown project id shows a not found message with a way back', async () => {
  await renderAt('/does-not-exist');

  expect(screen.getByText(/Project not found/)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Back to projects' })).toHaveAttribute('href', '/');
});

test('clicking a project card opens its details page', async () => {
  await renderAt('/');

  userEvent.click(screen.getByRole('heading', { name: 'ShopSphere' }));

  expect(await screen.findByRole('region', { name: 'Project information' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { level: 1, name: 'ShopSphere' })).toBeInTheDocument();
});

test('using the card menu does not open the details page', async () => {
  await renderAt('/');

  userEvent.click(screen.getByRole('button', { name: 'Actions for ShopSphere' }));

  expect(screen.queryByRole('region', { name: 'Project information' })).not.toBeInTheDocument();
});

test('the header logo links to the projects page', async () => {
  await renderAt('/project-001');

  userEvent.click(screen.getByRole('link', { name: 'BugFlow home' }));

  expect(await screen.findByRole('heading', { name: 'Projects' })).toBeInTheDocument();
});
