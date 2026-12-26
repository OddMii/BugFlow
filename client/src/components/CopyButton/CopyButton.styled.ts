import styled from 'styled-components';
import { theme } from '../../styles/theme';

export const Button = styled.button<{ $dark?: boolean }>`
  flex-shrink: 0;
  padding: 4px 10px;
  border: 1px solid ${({ $dark }: { $dark?: boolean }) => ($dark ? theme.codeMuted : theme.border)};
  border-radius: 6px;
  background: transparent;
  color: ${({ $dark }: { $dark?: boolean }) => ($dark ? theme.codeText : theme.TextSecondary)};
  font: inherit;
  font-size: 13px;
  cursor: pointer;

  svg {
    width: 14px;
    height: 14px;
    margin-right: 6px;
    vertical-align: -2px;
  }
`;
