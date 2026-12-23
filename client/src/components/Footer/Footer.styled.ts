import styled from 'styled-components';
import { theme } from '../../styles/theme';

export const FooterContainer = styled.footer`
  display: flex;
  justify-content: flex-start;
  align-items: flex-end;
  box-sizing: border-box;
  width: 100%;
  height: 64px;
  padding: 8px 16px;
  background-color: ${theme.footer};
`;

export const Version = styled.span`
  color: ${theme.border};
  font-size: 14px;
`;
