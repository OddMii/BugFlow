import { Notice } from './RefreshNotice.styled';

interface Props {
  isVisible: boolean;
}

const RefreshNotice = ({ isVisible }: Props) =>
  isVisible ? <Notice role="status">Could not refresh. Showing the last loaded data.</Notice> : null;

export default RefreshNotice;
