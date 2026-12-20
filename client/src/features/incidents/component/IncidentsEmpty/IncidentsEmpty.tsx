import { Box, Title, Hint, ClearButton } from './IncidentsEmpty.styled';

interface Props {
  onClear: () => void;
}

const IncidentsEmpty = ({ onClear }: Props) => (
  <Box role="status">
    <Title>No incidents found</Title>
    <Hint>Try a different search term or change your filters.</Hint>
    <ClearButton type="button" onClick={onClear}>Clear filters</ClearButton>
  </Box>
);

export default IncidentsEmpty;
