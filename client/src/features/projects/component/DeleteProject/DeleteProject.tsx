import ConfirmDialog from '../../../../components/ConfirmDialog/ConfirmDialog';
import type { Project } from '../../../../pages/types/project.types';

interface Props {
  projectName: Project['name'];
  onCancel: () => void;
  onConfirm: () => void;
}

const DeleteProject = ({ projectName, onCancel, onConfirm }: Props) => (
  <ConfirmDialog
    message={`Do you want to delete ${projectName}?`}
    confirmLabel="Delete"
    onCancel={onCancel}
    onConfirm={onConfirm}
  />
);

export default DeleteProject;
