import styled from 'styled-components';
import { theme } from '../../../../styles/theme';
import type { ConnectionStatus } from '../../types/event.types';

const colors = {
  offline: { text: theme.TextSecondary, background: theme.border },
  awaiting_first_event: theme.status.investigating,
  connected: theme.status.resolved,
};

export const Badge = styled.span<{ $status: ConnectionStatus }>`
  padding: 3px 8px;
  border-radius: 6px;
  background: ${({ $status }: { $status: ConnectionStatus }) => colors[$status].background};
  color: ${({ $status }: { $status: ConnectionStatus }) => colors[$status].text};
  font-size: 13px;
  font-weight: 600;
`;
