import styled from 'styled-components';
import { theme } from '../../../../styles/theme';

export const Header = styled.div`
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 16px;
    text-align: left;
`;

export const Title = styled.h2`
    margin: 0 0 8px;
    color: ${theme.TextPrimary};
    font-size: 18px;
`;

export const Subtitle = styled.p`
    margin: 0;
    color: ${theme.TextSecondary};
    font-size: 14px;
`;

export const ReportButton = styled.button`
    flex-shrink: 0;
    padding: 10px 14px;
    border: none;
    border-radius: 8px;
    background: ${theme.primary};
    color: white;
    font: inherit;
    font-size: 14px;
    cursor: pointer;
`;
