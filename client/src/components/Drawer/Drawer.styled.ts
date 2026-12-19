import styled from 'styled-components';
import { theme } from '../../styles/theme';

export const Overlay = styled.div`
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  justify-content: flex-end;
  background: rgba(15, 23, 42, 0.35);
  translate: transform 0.3s ease-in-out;
`;

export const Drawer = styled.aside`
  display: flex;
  flex-direction: column;
  width: min(440px, 100%);
  height: 100%;
  box-sizing: border-box;
  overflow-y: auto;
  padding-bottom: 24px;
  background: white;
  box-shadow: -4px 0 16px rgba(0, 0, 0, 0.2);
  text-align: left;
`;

export const DrawerHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  padding: 24px;
  border-bottom: 1px solid ${theme.border};

  h2 {
    margin: 0;
    color: ${theme.TextPrimary};
    font-size: 20px;
  }

  p {
    margin: 8px 0 0;
    color: ${theme.TextSecondary};
    font-size: 14px;
  }
`;

export const CloseButton = styled.button`
  border: none;
  background: none;
  color: ${theme.TextSecondary};
  font-size: 24px;
  line-height: 1;
  cursor: pointer;
`;
