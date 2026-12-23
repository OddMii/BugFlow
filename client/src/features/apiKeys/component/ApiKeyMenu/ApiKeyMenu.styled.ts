import styled from 'styled-components';
import { theme } from '../../../../styles/theme';

export const MenuArea = styled.div`
  position: relative;
`;

export const MenuButton = styled.button`
  padding: 2px 8px;
  border: none;
  border-radius: 6px;
  background: none;
  color: ${theme.TextSecondary};
  font-size: 20px;
  line-height: 1;
  cursor: pointer;

  &:hover,
  &[aria-expanded='true'] {
    background: ${theme.background};
  }
`;

export const Menu = styled.div`
  position: absolute;
  z-index: 10;
  top: calc(100% + 4px);
  right: 0;
  padding: 6px;
  border: 1px solid ${theme.border};
  border-radius: 10px;
  background: white;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.12);
  white-space: nowrap;
`;

export const MenuItem = styled.button`
  padding: 8px 12px;
  border: none;
  border-radius: 6px;
  background: none;
  color: ${theme.danger};
  font: inherit;
  font-size: 14px;
  cursor: pointer;

  &:hover {
    background: ${theme.background};
  }
`;
