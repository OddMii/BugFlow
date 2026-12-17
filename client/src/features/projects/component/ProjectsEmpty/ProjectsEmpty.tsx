import { Box, Title, Hint, ClearButton } from './ProjectsEmpty.styled';

interface Props {
  onClear: () => void;
}

const ProjectsEmpty = ({ onClear }: Props) => (
  <Box role="status">
    <Title>No projects found</Title>
    <Hint>Try a different search term or change your filters.</Hint>
    <ClearButton type="button" onClick={onClear}>Clear filters</ClearButton>
  </Box>
);

export default ProjectsEmpty;
