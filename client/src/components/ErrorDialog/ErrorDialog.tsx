import Dialog from '../Dialog/Dialog';
import { Button } from '../Dialog/Dialog.styled';
import alert from '../../images/alert.svg';

interface Props {
  message: string;
  onClose: () => void;
  // Given only when repeating the request may help (no connection, server fault).
  onRetry?: () => void;
}

const ErrorDialog = ({ message, onClose, onRetry }: Props) => (
  <Dialog icon={alert} message={message} onClose={onClose}>
    {onRetry && <Button type="button" autoFocus onClick={onRetry}>Try again</Button>}
    <Button type="button" autoFocus={!onRetry} onClick={onClose}>Close</Button>
  </Dialog>
);

export default ErrorDialog;
