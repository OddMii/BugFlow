import styled from 'styled-components';
import { theme } from '../../../../styles/theme';

export const Wrapper = styled.div`
  position: relative;
  flex: 1;
  min-width: 240px;
  max-width: 600px;
`;

export const SearchIcon = styled.svg`
  position: absolute;
  top: 50%;
  left: 12px;
  transform: translateY(-50%);
  color: ${theme.tag};
  pointer-events: none;
`;

export const Input = styled.input`
  box-sizing: border-box;
  width: 100%;
  padding: 12px 14px 12px 36px;
  border: 1px solid ${theme.border};
  border-radius: 8px;
  background: white;
  color: ${theme.TextPrimary};
  font: inherit;
  font-size: 14px;

  &:focus {
    outline: 2px solid ${theme.primary};
    outline-offset: 0;
  }
`;
