import styled from 'styled-components';
import { theme } from '../../../../styles/theme';

export const Card = styled.section`
    box-sizing: border-box;
    padding: 20px 24px;
    background: white;
    border: 1px solid ${theme.border};
    border-radius: 12px;
    text-align: left;
`;

export const CardTitle = styled.h2`
    margin: 0 0 8px;
    color: ${theme.TextPrimary};
    font-size: 16px;
`;

export const Fields = styled.dl`
    margin: 0;
`;

export const Field = styled.div`
    padding: 16px 0;

    & + & {
        border-top: 1px solid ${theme.border};
    }

    &:last-child {
        padding-bottom: 0;
    }
`;

export const Label = styled.dt`
    margin-bottom: 8px;
    color: ${theme.TextSecondary};
    font-size: 14px;
`;

export const Value = styled.dd`
    margin: 0;
    color: ${theme.TextPrimary};
    font-size: 14px;
    line-height: 1.5;
    overflow-wrap: anywhere;
`;

export const TechnologyList = styled.ul`
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;

    li {
        padding: 4px 8px;
        border-radius: 6px;
        background: ${theme.PrimaryLight};
        color: ${theme.primary};
        font-size: 13px;
    }
`;

export const WebsiteLink = styled.a`
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: ${theme.primary};
    text-decoration: none;

    &:hover {
        text-decoration: underline;
    }
`;

export const Stats = styled.div`
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 16px;
    margin-top: 16px;
`;

export const StatCard = styled(Card)`
    display: flex;
    flex-direction: column;
    gap: 6px;

    img {
        width: 16px;
        height: 16px;
    }

    p {
        margin: 0;
        color: ${theme.TextSecondary};
        font-size: 14px;
    }

    strong {
        color: ${theme.TextPrimary};
        font-size: 14px;
    }
`;
