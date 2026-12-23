import styled from 'styled-components';
import { theme } from '../../../../styles/theme';

export const Card = styled.section`
  box-sizing: border-box;
  margin-top: 16px;
  padding: 20px 24px;
  background: white;
  border: 1px solid ${theme.border};
  border-radius: 12px;
  text-align: left;
`;

export const Header = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 8px;
`;

export const Title = styled.h2`
  margin: 0;
  color: ${theme.TextPrimary};
  font-size: 16px;
`;

export const Side = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

export const RefreshButton = styled.button`
  padding: 4px 10px;
  border: 1px solid ${theme.border};
  border-radius: 6px;
  background: transparent;
  color: ${theme.TextSecondary};
  font: inherit;
  font-size: 13px;
  cursor: pointer;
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
  padding: 14px 0;

  & + & {
    border-top: 1px solid ${theme.border};
  }
`;

export const Info = styled.div`
  min-width: 0;
`;

export const EventMessage = styled.div`
  font-weight: 600;
  overflow-wrap: anywhere;
`;

export const Meta = styled.span`
  display: block;
  margin-top: 2px;
  color: ${theme.TextSecondary};
  font-size: 13px;
`;

export const Received = styled.em`
  color: ${theme.success};
  font-size: 13px;
  font-style: normal;
`;

export const Empty = styled.p`
  margin: 0;
  color: ${theme.TextSecondary};
`;
