import Dialog from '../Dialog/Dialog';
import { Button } from '../Dialog/Dialog.styled';
import alert from '../../images/alert.svg';

interface Props {
  message: string;
  onClose: () => void;
}

const ErrorDialog = ({ message, onClose }: Props) => (
  <Dialog icon={alert} message={message} onClose={onClose}>
    <Button type="button" autoFocus onClick={onClose}>Close</Button>
  </Dialog>
);

export default ErrorDialog;
