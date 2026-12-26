import { Box, RetryButton } from './EventHistoryError.styled';

interface Props {
  onRetry: () => void;
}

const EventHistoryError = ({ onRetry }: Props) => (
  <Box>
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5v5M12 16h.01" />
    </svg>
    <p role="alert">Failed to load events</p>
    <RetryButton type="button" onClick={onRetry}>Retry</RetryButton>
  </Box>
);

export default EventHistoryError;
