import styled from 'styled-components';
import { theme } from '../../../../styles/theme';

export const Card = styled.div`
    position: relative;
    display: flex;
    flex-direction: column;
    box-sizing: border-box;
    width: 350px;
    height: 270px;
    padding: 12px;
    background: white;
    border: 1px solid ${theme.border};
    border-radius: 10px;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
    text-align: left;
    cursor: pointer;
`;

export const TitleRow = styled.div`
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 16px 0;

    img {
        flex-shrink: 0;
    }
`;

export const Title = styled.h3`
    margin: 0;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: ${theme.TextPrimary};
    font-size: 16px;
`;

export const Description = styled.p`
    color: ${theme.TextSecondary};
    font-size: 13px;
    line-height: 1.5;
    margin: 0;
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 4;
    min-height: 6em;
    overflow: hidden;
    overflow-wrap: anywhere;
`;

export const UpdatedAt = styled.p`
    color: ${theme.TextSecondary};
    font-size: 12px;
    margin: 15px 0 10px 5px;
`;
