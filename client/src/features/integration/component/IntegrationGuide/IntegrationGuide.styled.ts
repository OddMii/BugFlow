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

export const Title = styled.h2`
  margin: 0 0 12px;
  color: ${theme.TextPrimary};
  font-size: 16px;
`;

export const Steps = styled.ol`
  margin: 0 0 16px;
  padding-left: 20px;
  color: ${theme.TextPrimary};
  font-size: 14px;
  line-height: 1.8;
`;

export const Label = styled.p`
  margin: 0;
  color: ${theme.TextSecondary};
  font-size: 13px;
`;

export const EndpointBox = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin: 4px 0 16px;
  padding: 10px 12px;
  border: 1px solid ${theme.border};
  border-radius: 8px;
  font-size: 14px;

  strong {
    margin-right: 8px;
    color: ${theme.success};
    font-size: 12px;
  }

  code {
    color: ${theme.TextPrimary};
    word-break: break-all;
  }
`;

export const Tabs = styled.div`
  display: flex;
  gap: 4px;
  margin-bottom: 12px;
`;

export const Tab = styled.button<{ $active: boolean }>`
  padding: 6px 14px;
  border: none;
  border-radius: 8px;
  background: ${({ $active }: { $active: boolean }) => ($active ? theme.border : 'transparent')};
  color: ${({ $active }: { $active: boolean }) => ($active ? theme.TextPrimary : theme.tag)};
  font: inherit;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
`;

export const Note = styled.p`
  margin: -8px 0 16px;
  color: ${theme.TextSecondary};
  font-size: 13px;
`;
