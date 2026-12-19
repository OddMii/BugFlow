import styled from 'styled-components';
import { theme } from '../../../../styles/theme';

export const Footer = styled.div`
  display: flex;
  align-items: baseline;
  gap: 8px;
`;

export const CharacterCount = styled.span`
  /* Keeps the counter on the right whether or not an error is beside it. */
  margin-left: auto;
  color: ${theme.TextSecondary};
  font-size: 13px;
`;
