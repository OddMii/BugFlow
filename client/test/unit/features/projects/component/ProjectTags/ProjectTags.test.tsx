import { expect, test } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ProjectTags from '../../../../../../src/features/projects/component/ProjectTags/ProjectTags';

// jsdom has no layout, so every tag measures 0 wide and none overflows; force overflow via clientWidth.
const renderOverflowing = () => {
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, value: 0 });
  return render(
    <div data-testid="card">
      <ProjectTags technologies={['React', 'Node', 'Docker']} />
    </div>
  );
};

test('hidden tags card is rendered outside the project card', async () => {
  renderOverflowing();
  const button = screen.getByRole('button', { name: /^\+/ });
  await userEvent.click(button);
  const hidden = screen.getAllByText('React').find((el) => el.closest('ul') && !el.closest('[data-testid="card"]'));
  expect(hidden).toBeDefined();
  expect(button).toHaveAttribute('aria-expanded', 'true');
});

test('closes on Escape', async () => {
  renderOverflowing();
  const button = screen.getByRole('button', { name: /^\+/ });
  await userEvent.click(button);
  await userEvent.keyboard('{Escape}');
  expect(button).toHaveAttribute('aria-expanded', 'false');
});

test('more button gets the primary background only while the card is open', async () => {
  renderOverflowing();
  const button = screen.getByRole('button', { name: /^\+/ });
  const background = () => getComputedStyle(button).backgroundColor;
  const closed = background();
  await userEvent.click(button);
  expect(background()).toBe('rgb(14, 116, 144)');
  await userEvent.keyboard('{Escape}');
  expect(background()).toBe(closed);
});
