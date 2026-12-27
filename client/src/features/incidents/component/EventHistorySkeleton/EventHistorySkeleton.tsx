import { Row, Rows, Lines } from './EventHistorySkeleton.styled';
import { SkeletonBlock, VisuallyHidden } from '../../../../components/Skeleton/Skeleton.styled';

const ROW_COUNT = 3;

const EventHistorySkeleton = () => (
  <div role="status" aria-busy="true">
    <VisuallyHidden>Loading events…</VisuallyHidden>
    <Rows aria-hidden="true">
      {Array.from({ length: ROW_COUNT }, (_, index) => (
        <Row key={index}>
          <SkeletonBlock $width="28px" $height="28px" />
          <Lines>
            <SkeletonBlock $width="80%" $height="8px" />
            <SkeletonBlock $width="55%" $height="8px" />
          </Lines>
        </Row>
      ))}
    </Rows>
  </div>
);

export default EventHistorySkeleton;
