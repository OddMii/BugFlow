import styled from 'styled-components';
import { theme } from '../../../../styles/theme';
import type { ActivityActor, ActivityKind } from '../../utils/getActivityEvents';

const KIND_COLORS: Record<ActivityKind, string> = {
  created: theme.tag,
  investigating: theme.status.investigating.text,
  resolved: theme.status.resolved.text,
  reopened: theme.status.open.text,
  opened: theme.status.open.text,
};

export const Card = styled.section`
  margin-top: 12px;
  padding: 16px 12px;
  border: 1px solid ${theme.border};
  border-radius: 10px;
  background: white;
  overflow-wrap: anywhere;
`;

export const Header = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-bottom: 16px;
  border-bottom: 1px solid ${theme.border};

  h3 {
    margin: 0;
    color: ${theme.TextPrimary};
    font-size: 14px;
  }

  span {
    color: ${theme.TextSecondary};
    font-size: 12px;
  }
`;

export const List = styled.ol`
  margin: 16px 0 0;
  padding: 0;
  list-style: none;
`;

export const Item = styled.li`
  position: relative;
  padding: 0 0 16px 28px;

  /* The line that joins an event's icon to the next one. */
  &:not(:last-child)::before {
    content: '';
    position: absolute;
    top: 20px;
    bottom: 2px;
    left: 8px;
    border-left: 2px solid ${theme.border};
  }

  &:last-child {
    padding-bottom: 0;
  }
`;

export const Icon = styled.span<{ $kind: ActivityKind }>`
  position: absolute;
  top: 0;
  left: 0;
  display: flex;
  color: ${({ $kind }: { $kind: ActivityKind }) => KIND_COLORS[$kind]};
`;

export const EventHeader = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 4px 8px;

  h4 {
    margin: 0;
    color: ${theme.TextPrimary};
    font-size: 13px;
  }

  time {
    color: ${theme.TextSecondary};
    font-size: 12px;
  }
`;

// The same colors as the Manual / Automatic tags, so the system's actions stand out.
export const Actor = styled.p<{ $actor: ActivityActor }>`
  width: fit-content;
  margin: 6px 0 0;
  padding: 2px 8px;
  border-radius: 999px;
  color: ${({ $actor }: { $actor: ActivityActor }) => theme.source[$actor === 'system' ? 'automatic' : 'manual'].text};
  background: ${({ $actor }: { $actor: ActivityActor }) => theme.source[$actor === 'system' ? 'automatic' : 'manual'].background};
  font-size: 11px;
  font-weight: 600;
`;

export const Transition = styled.p`
  margin: 6px 0 0;
  color: ${theme.TextSecondary};
  font-size: 12px;
`;

export const Note = styled.div`
  margin-top: 10px;
  padding: 8px 10px;
  border-radius: 8px;
  background: ${theme.background};
`;

export const Footer = styled.div`
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid ${theme.border};
  text-align: center;

  p {
    margin: 0 0 12px;
    color: ${theme.TextSecondary};
    font-size: 12px;
  }
`;

export const Toggle = styled.button`
  width: 100%;
  padding: 8px 12px;
  border: 1px solid ${theme.border};
  border-radius: 999px;
  background: white;
  color: ${theme.TextPrimary};
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;

  &:hover {
    background: ${theme.background};
  }
`;
