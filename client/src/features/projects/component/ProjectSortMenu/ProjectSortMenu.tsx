import SelectMenu from '../../../../components/SelectMenu/SelectMenu';
import { PROJECT_SORT_OPTIONS } from '../../constants/projectSortOptions';
import type { ProjectSortKey } from '../../constants/projectSortOptions';

interface Props {
  value: ProjectSortKey;
  onChange: (value: ProjectSortKey) => void;
}

const ProjectSortMenu = ({ value, onChange }: Props) => {
  const current = PROJECT_SORT_OPTIONS.find((option) => option.value === value);

  return (
    <SelectMenu
      options={PROJECT_SORT_OPTIONS}
      value={value}
      onChange={onChange}
      menuLabel="Sort projects"
      triggerLabel={`Sort projects: ${current?.label}`}
      triggerText={current?.label ?? ''}
      icon={
        <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M7 20V4M3 8l4-4 4 4M17 4v16M13 16l4 4 4-4" />
        </svg>
      }
    />
  );
};

export default ProjectSortMenu;
