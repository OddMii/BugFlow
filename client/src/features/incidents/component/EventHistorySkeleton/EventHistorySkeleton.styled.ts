import styled from 'styled-components';

export const Rows = styled.div`
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-top: 16px;
`;

export const Row = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;

  > :first-child {
    flex-shrink: 0;
  }
`;

export const Lines = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 6px;
`;
