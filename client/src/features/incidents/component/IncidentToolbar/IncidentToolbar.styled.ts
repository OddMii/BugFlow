import styled from 'styled-components';
import { theme } from '../../../../styles/theme';

export const Toolbar = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 12px;
`;

export const Search = styled.div`
  position: relative;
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

export const Menus = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
  gap: 8px;
`;
