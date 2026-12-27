import styled from 'styled-components';
import { theme } from '../../../../styles/theme';

export const Box = styled.div`
  margin-bottom: 14px;
  padding: 12px;
  border: 1px solid ${theme.border};
  border-radius: 8px;
  background: ${theme.background};
`;

export const EventId = styled.p`
  margin: 0 0 12px;
  color: ${theme.TextSecondary};
  font-size: 13px;
`;
