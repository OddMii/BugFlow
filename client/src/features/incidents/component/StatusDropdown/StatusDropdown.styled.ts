import styled from 'styled-components';
import { theme } from '../../../../styles/theme';
import type { IncidentStatus } from '../../types/incident.types';

export const Wrapper = styled.div`
  position: relative;
`;

export const Trigger = styled.button<{ $status: IncidentStatus }>`
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 3px 8px;
  border: 1px solid ${({ $status }: { $status: IncidentStatus }) => `${theme.status[$status].text}66`};
  border-radius: 6px;
  background: ${({ $status }: { $status: IncidentStatus }) => theme.status[$status].background};
  color: ${({ $status }: { $status: IncidentStatus }) => theme.status[$status].text};
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  text-transform: capitalize;
  cursor: pointer;
`;

export const Menu = styled.div`
  position: absolute;
  z-index: 10;
  top: calc(100% + 4px);
  left: 0;
  width: 170px;
  padding: 6px;
  border: 1px solid ${theme.border};
  border-radius: 10px;
  background: white;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.12);
`;

export const Heading = styled.p`
  margin: 0;
  padding: 6px 10px;
  color: ${theme.TextSecondary};
  font-size: 13px;
  text-align: left;
`;

export const Option = styled.button<{ $status: IncidentStatus }>`
  display: flex;
  align-items: center;
  width: 100%;
  padding: 8px 10px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: ${({ $status }: { $status: IncidentStatus }) => theme.status[$status].text};
  font: inherit;
  font-size: 14px;
  text-transform: capitalize;
  cursor: pointer;

  &:hover,
  &[aria-checked='true'] {
    background: ${theme.background};
  }
`;

export const Check = styled.span`
  margin-left: auto;
`;
