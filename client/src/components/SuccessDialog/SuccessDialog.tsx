import Dialog from '../Dialog/Dialog';
import { Button } from '../Dialog/Dialog.styled';
import check from '../../images/check.svg';

export type SuccessAction = 'created' | 'edited' | 'deleted';

interface Props {
  subject: 'project' | 'bug';
  name: string;
  action: SuccessAction;
  onClose: () => void;
}

const SuccessDialog = ({ subject, name, action, onClose }: Props) => (
  <Dialog icon={check} message={`The ${subject} "${name}" has been ${action} successfully`} onClose={onClose}>
    <Button type="button" data-confirm="true" autoFocus onClick={onClose}>Confirm</Button>
  </Dialog>
);

export default SuccessDialog;
