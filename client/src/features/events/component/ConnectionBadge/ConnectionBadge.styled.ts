import styled from 'styled-components';
import { theme } from '../../../../styles/theme';
import type { ConnectionStatus } from '../../types/event.types';

const colors = {
  waiting: { text: theme.TextSecondary, background: theme.border },
  connected: theme.status.resolved,
  inactive: theme.status.investigating,
};

export const Badge = styled.span<{ $status: ConnectionStatus }>`
  padding: 3px 8px;
  border-radius: 6px;
  background: ${({ $status }: { $status: ConnectionStatus }) => colors[$status].background};
  color: ${({ $status }: { $status: ConnectionStatus }) => colors[$status].text};
  font-size: 13px;
  font-weight: 600;
`;
