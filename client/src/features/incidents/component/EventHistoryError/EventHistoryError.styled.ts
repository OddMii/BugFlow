import styled from 'styled-components';
import { theme } from '../../../../styles/theme';

export const Box = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 24px 0 12px;
  color: ${theme.TextPrimary};
  font-size: 13px;

  svg {
    width: 24px;
    height: 24px;
    color: ${theme.danger};
  }

  p {
    margin: 0;
  }
`;

export const RetryButton = styled.button`
  padding: 6px 12px;
  border: 1px solid ${theme.border};
  border-radius: 8px;
  background: white;
  color: ${theme.TextPrimary};
  font: inherit;
  cursor: pointer;
`;
