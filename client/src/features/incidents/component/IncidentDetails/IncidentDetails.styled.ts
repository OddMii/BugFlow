import styled from 'styled-components';
import { theme } from '../../../../styles/theme';

export const Code = styled.p`
  margin: 16px 0 4px;
  color: ${theme.TextSecondary};
  font-size: 13px;
`;

export const Title = styled.h2`
  margin: 0 0 16px;
  color: ${theme.TextPrimary};
  font-size: 18px;
  overflow-wrap: anywhere;
`;

export const Badges = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;

  > span {
    padding: 3px 4px;
    font-size: 12px;
  }
`;

export const Badge = styled.span<{ $color: string; $background?: string }>`
  border: 1px solid ${({ $color }) => `${$color}66`};
  border-radius: 6px;
  background: ${({ $color, $background }) => $background ?? `${$color}1F`};
  color: ${({ $color }) => $color};
`;

export const Card = styled.section`
  margin-bottom: 12px;
  padding: 16px 12px;
  border: 1px solid ${theme.border};
  border-radius: 10px;
  background: white;
  overflow-wrap: anywhere;

  h3 {
    margin: 0 0 16px;
    color: ${theme.TextPrimary};
    font-size: 14px;
  }
`;

export const Description = styled.p`
  margin: 0;
  padding-bottom: 20px;
  border-bottom: 1px solid ${theme.border};
  color: ${theme.TextSecondary};
  font-size: 14px;
  white-space: pre-wrap;
`;

export const Facts = styled.dl`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin: 16px 0 0;
  font-size: 13px;

  dt {
    margin-bottom: 4px;
    color: ${theme.TextSecondary};
  }

  dd {
    margin: 0;
    color: ${theme.TextPrimary};
    font-weight: 600;
  }
`;

export const Section = styled.div`
  & + & {
    margin-top: 20px;
    padding-top: 20px;
    border-top: 1px solid ${theme.border};
  }
`;

export const Label = styled.h4`
  margin: 16px 0 8px;
  color: ${theme.TextSecondary};
  font-size: 13px;
  font-weight: normal;

  &:first-child {
    margin-top: 0;
  }
`;

export const Text = styled.p<{ $color?: string }>`
  margin: 0;
  color: ${({ $color }) => $color ?? theme.TextSecondary};
  font-size: 14px;
  white-space: pre-wrap;
`;

export const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 16px;
`;

export const ActionButton = styled.button`
  padding: 8px 12px;
  border: 1px solid ${theme.border};
  border-radius: 8px;
  background: white;
  color: ${theme.TextPrimary};
  font: inherit;
  font-size: 14px;
  cursor: pointer;

  &:hover {
    background: ${theme.background};
  }

  &[data-success='true'] {
    border-color: ${theme.success};
    background: ${theme.success};
    color: white;
  }

  &[data-danger='true'] {
    color: ${theme.danger};
  }
`;

export const ReopenButton = styled(ActionButton)`
  margin-left: auto;
`;
