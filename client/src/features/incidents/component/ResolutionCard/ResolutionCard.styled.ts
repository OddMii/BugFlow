import styled from 'styled-components';
import { theme } from '../../../../styles/theme';

export const Card = styled.section`
  margin-bottom: 12px;
  padding: 16px 12px;
  border: 1px solid ${theme.status.resolved.text}66;
  border-radius: 10px;
  background: white;
  overflow-wrap: anywhere;

  h3 {
    margin: 0;
    color: ${theme.TextPrimary};
    font-size: 14px;
  }
`;

export const Note = styled.div`
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid ${theme.border};
  color: ${theme.TextSecondary};
  font-size: 13px;

  h4 {
    margin: 0 0 8px;
    font-size: 13px;
    font-weight: normal;
  }

  p {
    margin: 0;
    color: ${theme.TextPrimary};
    font-size: 14px;
    white-space: pre-wrap;
  }
`;

export const ResolvedOn = styled.p`
  margin: 16px 0 0;
  padding-top: 16px;
  border-top: 1px solid ${theme.border};
  color: ${theme.TextSecondary};
  font-size: 13px;
`;
