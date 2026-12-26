import styled from 'styled-components';
import { theme } from '../../../../styles/theme';

export const Card = styled.section`
  margin-bottom: 12px;
  padding: 12px;
  border: 1px solid ${theme.border};
  border-radius: 10px;
  background: white;
  overflow-wrap: anywhere;
`;

export const Header = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;

  h3 {
    margin: 0;
    color: ${theme.TextPrimary};
    font-size: 14px;
  }

  > :last-child {
    margin-left: auto;
  }

  > :last-child > button {
    padding: 6px 12px;
    border-radius: 999px;
    font-size: 13px;
  }
`;

export const Count = styled.span`
  padding: 2px 8px;
  border-radius: 999px;
  background: ${theme.source.manual.background};
  color: ${theme.TextSecondary};
  font-size: 12px;
`;

export const Range = styled.p`
  margin: 12px 0;
  color: ${theme.TextSecondary};
  font-size: 13px;
`;

export const List = styled.ul`
  margin: 0;
  padding: 0;
  list-style: none;

  > li {
    border-top: 1px solid ${theme.border};
  }

  > li:last-child {
    border-bottom: 1px solid ${theme.border};
  }
`;

export const Pagination = styled.nav`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-top: 16px;
  color: ${theme.TextSecondary};
  font-size: 13px;
`;

export const PageButton = styled.button`
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  border: 1px solid ${theme.border};
  border-radius: 999px;
  background: white;
  color: ${theme.TextPrimary};
  font: inherit;
  cursor: pointer;

  &:disabled {
    opacity: 0.5;
    cursor: default;
  }
`;
