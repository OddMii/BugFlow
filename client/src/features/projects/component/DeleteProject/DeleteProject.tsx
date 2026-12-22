import ConfirmDialog from '../../../../components/ConfirmDialog/ConfirmDialog';
import type { Project } from '../../../../pages/types/project.types';

interface Props {
  projectName: Project['name'];
  incidentCount: number;
  onCancel: () => void;
  onConfirm: () => void | Promise<void>;
}

const DeleteProject = ({ projectName, incidentCount, onCancel, onConfirm }: Props) => {
  const question = `Do you want to delete ${projectName}?`;
  const warning = incidentCount === 1
    ? 'Its 1 incident will also be deleted.'
    : `Its ${incidentCount} incidents will also be deleted.`;

  return (
    <ConfirmDialog
      message={incidentCount > 0 ? `${question} ${warning}` : question}
      confirmLabel="Delete"
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
};

export default DeleteProject;
