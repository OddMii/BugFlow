import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import ConnectionBadge from '../../../../../src/features/events/component/ConnectionBadge/ConnectionBadge';

test.each([
  ['offline', 'Offline'],
  ['awaiting_first_event', 'Awaiting first event'],
  ['connected', 'Connected'],
] as const)('shows the label for %s', (status, label) => {
  render(<ConnectionBadge status={status} />);
  expect(screen.getByText(label)).toBeInTheDocument();
});
