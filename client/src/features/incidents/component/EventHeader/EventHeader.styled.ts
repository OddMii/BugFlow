import styled from 'styled-components';
import { theme } from '../../../../styles/theme';

export const EventButton = styled.button`
  display: flex;
  align-items: center;
  gap: 10px;
  /* Reaches the edges of the card, past its 12px padding. */
  width: calc(100% + 24px);
  margin: 0 -12px;
  padding: 8px 12px;
  border: none;
  background: none;
  color: ${theme.TextPrimary};
  font: inherit;
  font-size: 13px;
  text-align: left;
  cursor: pointer;

  &:hover {
    background: ${theme.background};
  }
`;

export const EventIcon = styled.span`
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 6px;
  background: ${theme.statusCode.serverError.background};
  color: ${theme.danger};
`;

export const EventText = styled.span`
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 4px;
  min-width: 0;

  strong {
    display: -webkit-box;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    font-weight: 600;
  }

  span {
    color: ${theme.TextSecondary};
  }
`;

export const Chevron = styled.svg<{ $up: boolean }>`
  flex-shrink: 0;
  transform: ${({ $up }) => ($up ? 'rotate(180deg)' : 'none')};
`;
