import { SkeletonBlock } from '../../../../components/Skeleton/Skeleton.styled';
import { Card, Header, Label, Stats, Value } from '../ConnectionStatusCard/ConnectionStatusCard.styled';

const STAT_COUNT = 3;

const ConnectionStatusSkeleton = () => (
  <Card as="div" aria-hidden="true">
    <Header>
      <SkeletonBlock $width="150px" $height="20px" />
      <SkeletonBlock $width="90px" $height="24px" />
    </Header>
    <Stats as="div">
      {Array.from({ length: STAT_COUNT }, (_, index) => (
        <div key={index}>
          <Label as="div"><SkeletonBlock $width="100px" $height="16px" /></Label>
          <Value as="div"><SkeletonBlock $width="60px" $height="22px" /></Value>
        </div>
      ))}
    </Stats>
  </Card>
);

export default ConnectionStatusSkeleton;
