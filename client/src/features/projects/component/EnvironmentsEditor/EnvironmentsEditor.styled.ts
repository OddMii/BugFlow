import styled from 'styled-components';
import { theme } from '../../../../styles/theme';

export const Group = styled.fieldset`
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: none;

  legend {
    margin-bottom: 6px;
    padding: 0;
    color: ${theme.TextSecondary};
    font-size: 14px;
  }
`;

export const List = styled.ul`
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
`;

export const Row = styled.li`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
`;

export const AddRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
`;

export const NameInput = styled.input`
  flex: 1;
  min-width: 0;
  padding: 10px 12px;
  border: 1px solid ${theme.border};
  border-radius: 6px;
  font: inherit;
  font-size: 14px;

  &[aria-invalid='true'] {
    border-color: ${theme.danger};
  }
`;

export const DeleteButton = styled.button`
  display: flex;
  padding: 8px;
  border: none;
  background: none;
  cursor: pointer;

  img {
    width: 18px;
    height: 18px;
    margin: 0;
  }
`;

export const AddButton = styled.button`
  padding: 10px 14px;
  border: 1px solid ${theme.border};
  border-radius: 8px;
  background: ${theme.PrimaryLight};
  color: ${theme.primary};
  font: inherit;
  font-size: 14px;
  cursor: pointer;

  &:disabled {
    opacity: 0.5;
    cursor: default;
  }
`;

export const Hint = styled.p`
  margin: 0;
  color: ${theme.TextSecondary};
  font-size: 13px;
`;

export const LimitMessage = styled(Hint)`
  color: ${theme.danger};
`;

export const ErrorMessage = styled.span`
  flex-basis: 100%;
  color: ${theme.danger};
  font-size: 13px;
`;
