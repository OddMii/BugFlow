import styled, { css } from 'styled-components';
import { theme } from '../../../../styles/theme';

export const Text = styled.p<{ $color?: string; $isExpanded: boolean; $lines: number }>`
  margin: 0;
  color: ${({ $color }) => $color ?? theme.TextSecondary};
  font-size: 14px;
  line-height: 1.5;
  white-space: pre-wrap;

  ${({ $isExpanded, $lines }) =>
    !$isExpanded &&
    css`
      display: -webkit-box;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: ${$lines};
      overflow: hidden;
    `}
`;

export const Toggle = styled.button`
  margin-top: 8px;
  padding: 0;
  border: 0;
  background: none;
  color: ${theme.primary};
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;

  &:hover {
    text-decoration: underline;
  }
`;
