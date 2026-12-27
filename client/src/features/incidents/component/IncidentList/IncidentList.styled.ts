import styled from 'styled-components';
import { theme } from '../../../../styles/theme';

export const List = styled.ul`
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 20px 0 0;
  padding: 0;
  list-style: none;
  text-align: left;
`;

export const ResolveArea = styled.div`
  padding: 0 16px 16px;
`;

export const Count = styled.p`
  margin: 12px 0 0;
  color: ${theme.TextSecondary};
  font-size: 14px;
  text-align: left;
`;

export const Empty = styled.p`
  margin: 20px 0 0;
  color: ${theme.TextSecondary};
  font-size: 14px;
  text-align: left;
`;
