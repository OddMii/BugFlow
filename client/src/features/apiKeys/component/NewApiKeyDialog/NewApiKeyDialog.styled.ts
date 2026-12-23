import styled from 'styled-components';
import { theme } from '../../../../styles/theme';

export const KeyBox = styled.code`
  display: block;
  padding: 10px 12px;
  border: 1px solid ${theme.border};
  border-radius: 8px;
  background: ${theme.background};
  color: ${theme.TextPrimary};
  font-size: 13px;
  overflow-wrap: anywhere;
  user-select: all;
`;
