import { HeaderContainer, HeaderContent, LogoLink } from './Header.styled';
import bugflowicon from '../../images/bugflowicon.png';
import { PATHS } from '../../routes/paths';

const Header = () => {
  return (
    <HeaderContainer>
        <HeaderContent>
            <LogoLink to={PATHS.projects} aria-label="BugFlow home">
                <img src={bugflowicon} alt="BugFlow Icon" />
                <p>BugFlow</p>
            </LogoLink>
        </HeaderContent>
    </HeaderContainer>
  );
};

export default Header;
