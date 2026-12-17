import Dialog from '../Dialog/Dialog';
import { Button } from '../Dialog/Dialog.styled';
import type { Project } from '../../../../pages/types/project.types';
import trash from '../../../../images/trash.svg';

interface Props {
  projectName: Project['name'];
  onCancel: () => void;
  onConfirm: () => void;
}

const DeleteProject = ({ projectName, onCancel, onConfirm }: Props) => (
  <Dialog icon={trash} message={`Do you want to delete ${projectName}?`} onClose={onCancel}>
    <Button type="button" autoFocus onClick={onCancel}>Cancel</Button>
    <Button type="button" data-danger="true" onClick={onConfirm}>Delete</Button>
  </Dialog>
);

export default DeleteProject;
