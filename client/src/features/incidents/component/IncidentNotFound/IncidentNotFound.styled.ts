import styled from 'styled-components';
import { theme } from '../../../../styles/theme';

export const Message = styled.p`
    color: ${theme.TextSecondary};
    text-align: left;

    a {
        color: ${theme.primary};
    }
`;
