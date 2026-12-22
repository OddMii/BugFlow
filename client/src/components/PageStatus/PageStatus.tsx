import type { ReactNode } from 'react';
import { VisuallyHidden } from '../Skeleton/Skeleton.styled';
import { Box, RetryButton } from './PageStatus.styled';

interface Props {
  isLoading: boolean;
  error?: string;
  onRetry: () => void;
  // Shown instead of "Loading…" text.
  skeleton?: ReactNode;
}

// Shown instead of a page while its data is loading or could not be loaded.
const PageStatus = ({ isLoading, error, onRetry, skeleton }: Props) => {
  if (isLoading && skeleton) {
    return (
      <div role="status" aria-busy="true">
        <VisuallyHidden>Loading…</VisuallyHidden>
        {skeleton}
      </div>
    );
  }

  return (
    <Box>
      {isLoading ? (
        <p role="status">Loading…</p>
      ) : (
        <>
          <p role="alert">{error}</p>
          <RetryButton type="button" onClick={onRetry}>Try again</RetryButton>
        </>
      )}
    </Box>
  );
};

export default PageStatus;
