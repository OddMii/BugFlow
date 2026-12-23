import styled from 'styled-components';
import { theme } from '../../../../styles/theme';

export const Card = styled.section`
  box-sizing: border-box;
  margin-bottom: 16px;
  padding: 20px 24px;
  background: white;
  border: 1px solid ${theme.border};
  border-radius: 12px;
  text-align: left;
`;

export const Header = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 16px;
  border-bottom: 1px solid ${theme.border};
`;

export const Title = styled.h2`
  margin: 0;
  color: ${theme.TextPrimary};
  font-size: 16px;
`;

export const Stats = styled.dl`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  margin: 16px 0 0;

  @media (max-width: 600px) {
    grid-template-columns: 1fr;
  }
`;

export const Label = styled.dt`
  color: ${theme.TextSecondary};
  font-size: 13px;
`;

export const Value = styled.dd`
  margin: 4px 0 0;
  color: ${theme.TextPrimary};
  font-size: 18px;
  font-weight: 600;
`;

export const Hint = styled.p`
  margin: 16px 0 0;
  color: ${theme.TextSecondary};
  font-size: 13px;
`;
