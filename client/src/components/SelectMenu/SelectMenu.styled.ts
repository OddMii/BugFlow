import styled from 'styled-components';
import { theme } from '../../styles/theme';

export const Wrapper = styled.div<{ $width: string }>`
  position: relative;
  width: ${({ $width }: { $width: string }) => $width};
`;

export const Trigger = styled.button`
  display: flex;
  align-items: center;
  gap: 10px;
  box-sizing: border-box;
  width: 100%;
  padding: 12px 14px;
  border: 1px solid ${theme.border};
  border-radius: 8px;
  background: white;
  color: ${theme.TextPrimary};
  font: inherit;
  font-size: 14px;
  text-align: left;
  cursor: pointer;
`;

export const Text = styled.span`
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

export const Chevron = styled.svg`
  flex-shrink: 0;
  margin-left: auto;
  color: ${theme.tag};
`;

export const Menu = styled.ul`
  position: absolute;
  z-index: 10;
  top: calc(100% + 4px);
  left: 0;
  box-sizing: border-box;
  width: 100%;
  margin: 0;
  padding: 6px;
  list-style: none;
  border: 1px solid ${theme.border};
  border-radius: 10px;
  background: white;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.12);
`;

export const Option = styled.li<{ $selected: boolean }>`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 9px 10px;
  border-radius: 6px;
  background: ${({ $selected }) => ($selected ? theme.background : 'transparent')};
  color: ${theme.TextPrimary};
  font-size: 14px;
  cursor: pointer;

  &:hover {
    background: ${theme.background};
  }
`;

export const Check = styled.span`
  width: 14px;
`;
