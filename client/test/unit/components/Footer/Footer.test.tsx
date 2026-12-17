import { render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import Footer from '../../../../src/components/Footer/Footer';

afterEach(() => vi.unstubAllEnvs());

test('shows the app version in the footer', () => {
  vi.stubEnv('REACT_APP_VERSION', '2.5.1');

  render(<Footer />);

  expect(screen.getByRole('contentinfo')).toHaveTextContent('v2.5.1');
});

test('shows no version text when the version is unknown', () => {
  vi.stubEnv('REACT_APP_VERSION', '');

  render(<Footer />);

  expect(screen.getByRole('contentinfo')).toBeEmptyDOMElement();
});
