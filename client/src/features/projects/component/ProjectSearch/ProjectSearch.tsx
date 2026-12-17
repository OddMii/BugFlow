import type { ChangeEvent } from 'react';
import { Wrapper, SearchIcon, Input } from './ProjectSearch.styled';

interface Props {
  value: string;
  onChange: (value: string) => void;
}

const ProjectSearch = ({ value, onChange }: Props) => (
  <Wrapper role="search">
    <SearchIcon aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </SearchIcon>
    <Input
      type="search"
      aria-label="Search projects"
      placeholder="Search projects..."
      value={value}
      onChange={(event: ChangeEvent<HTMLInputElement>) => onChange(event.target.value)}
    />
  </Wrapper>
);

export default ProjectSearch;
