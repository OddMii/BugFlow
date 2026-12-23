import styled from 'styled-components';
import { theme } from '../../../../styles/theme';

export const Card = styled.section`
    box-sizing: border-box;
    padding: 20px 24px;
    background: white;
    border: 1px solid ${theme.border};
    border-radius: 12px;
    text-align: left;

    h2 {
        margin: 0 0 8px;
        color: ${theme.TextPrimary};
        font-size: 16px;
    }

    p {
        margin: 0;
    }
`;
