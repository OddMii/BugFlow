import styled from 'styled-components';
import { theme } from '../../styles/theme';

export const Box = styled.div`
  padding: 24px 0;
  color: ${theme.TextSecondary};

  p {
    margin: 0 0 12px;
  }
`;

export const RetryButton = styled.button`
  padding: 8px 16px;
  border: 1px solid ${theme.border};
  border-radius: 8px;
  background: white;
  color: ${theme.TextPrimary};
  font: inherit;
  cursor: pointer;
`;
