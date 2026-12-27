import { Link } from 'react-router-dom';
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

export const Hint = styled.span`
  color: ${theme.TextSecondary};
  font-size: 13px;
`;

export const List = styled.ul`
  margin: 0;
  padding: 0;
  list-style: none;
`;

export const Row = styled.li`
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 14px 0;

  border-top: 1px solid ${theme.border};

  /* Keeps the Show more button above the link that covers the row. */
  button {
    position: relative;
    z-index: 1;
  }
`;

export const Icon = styled.svg`
  flex-shrink: 0;
  margin-top: 3px;
  fill: none;
  stroke: ${theme.success};
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
`;

export const Info = styled.div`
  flex: 1;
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

export const IncidentLink = styled(Link)`
  display: inline-flex;
  gap: 6px;
  margin-top: 4px;
  color: ${theme.primary};
  font-size: 13px;
  text-decoration: none;

  span + span {
    text-decoration: underline;
  }

  &::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: 6px;
  }

  &:hover {
    color: ${theme.PrimaryDark};
  }

  &:focus-visible {
    outline: none;
  }

  &:focus-visible::after {
    outline: 2px solid ${theme.primary};
  }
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
