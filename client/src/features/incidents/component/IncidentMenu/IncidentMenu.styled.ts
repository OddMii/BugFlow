import styled from 'styled-components';
import { theme } from '../../../../styles/theme';

export const MenuArea = styled.div`
  position: absolute;
  top: 10px;
  right: 12px;
`;

export const MenuButton = styled.button`
  padding: 4px 8px;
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
  display: flex;
  flex-direction: column;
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
  color: ${theme.TextPrimary};
  font: inherit;
  font-size: 14px;
  text-align: left;
  text-decoration: none;
  cursor: pointer;

  &:hover {
    background: ${theme.background};
  }

  &[data-success='true'] {
    color: ${theme.success};
  }

  &[data-danger='true'] {
    color: ${theme.danger};
  }
`;

export const Separator = styled.hr`
  width: 100%;
  margin: 6px 0;
  border: 0;
  border-top: 1px solid ${theme.border};
`;
