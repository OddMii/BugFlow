import styled from 'styled-components';
import { theme } from '../../../../styles/theme';

export const Card = styled.section`
  box-sizing: border-box;
  padding: 20px 24px;
  background: white;
  border: 1px solid ${theme.border};
  border-radius: 12px;
  text-align: left;
`;

export const Title = styled.h2`
  margin: 0 0 8px;
  color: ${theme.TextPrimary};
  font-size: 16px;
`;

export const List = styled.ul`
  margin: 0;
  padding: 0;
  list-style: none;
`;

export const Row = styled.li`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 0;

  & + & {
    border-top: 1px solid ${theme.border};
  }
`;

export const Info = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  color: ${theme.TextSecondary};
  font-size: 14px;

  strong {
    color: ${theme.TextPrimary};
    font-size: 15px;
  }

  code {
    color: ${theme.tag};
    font-size: 13px;
  }
`;

export const Side = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

export const Badge = styled.span<{ $active: boolean }>`
  padding: 3px 8px;
  border-radius: 6px;
  background: ${({ $active }: { $active: boolean }) => ($active ? theme.status.resolved.background : theme.border)};
  color: ${({ $active }: { $active: boolean }) => ($active ? theme.status.resolved.text : theme.TextSecondary)};
  font-size: 13px;
  font-weight: 600;
`;

export const Empty = styled.p`
  margin: 0;
  color: ${theme.TextSecondary};
`;

export const Header = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 8px;

  h2 {
    margin: 0;
  }
`;

export const CreateButton = styled.button`
  flex-shrink: 0;
  padding: 10px 14px;
  border: none;
  border-radius: 8px;
  background: ${theme.primary};
  color: white;
  font: inherit;
  font-size: 14px;
  cursor: pointer;
`;
