import { FooterContainer, Version } from './Footer.styled';
import formatAppVersion from '../../utils/formatAppVersion';

const Footer = () => {
  const version = formatAppVersion(process.env.REACT_APP_VERSION);

  return <FooterContainer>{version && <Version>{version}</Version>}</FooterContainer>;
};

export default Footer;
