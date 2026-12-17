import Dialog from '../Dialog/Dialog';
import { Button } from '../Dialog/Dialog.styled';
import type { Project } from '../../../../pages/types/project.types';
import check from '../../../../images/check.svg';

export type ProjectAction = 'created' | 'edited' | 'deleted';

interface Props {
  projectName: Project['name'];
  action: ProjectAction;
  onClose: () => void;
}

const ProjectSuccess = ({ projectName, action, onClose }: Props) => (
  <Dialog icon={check} message={`The project "${projectName}" has been ${action} successfully`} onClose={onClose}>
    <Button type="button" data-confirm="true" autoFocus onClick={onClose}>Confirm</Button>
  </Dialog>
);

export default ProjectSuccess;
