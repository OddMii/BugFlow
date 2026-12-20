import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import StatusBadge from '../../../../../../src/features/incidents/component/StatusBadge/StatusBadge';
import { STATUS_OPTIONS } from '../../../../../../src/features/incidents/constants/bugReportOptions';

test.each(STATUS_OPTIONS)('shows the status %s', (status) => {
  render(<StatusBadge status={status} />);
  expect(screen.getByText(status)).toBeInTheDocument();
});
