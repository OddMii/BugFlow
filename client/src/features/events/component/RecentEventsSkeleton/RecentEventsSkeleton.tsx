import { SkeletonBlock } from '../../../../components/Skeleton/Skeleton.styled';
import { Card, Header, List, Meta, Row } from '../RecentEvents/RecentEvents.styled';

const ROW_COUNT = 3;

const RecentEventsSkeleton = () => (
  <Card as="div" aria-hidden="true">
    <Header>
      <SkeletonBlock $width="130px" $height="20px" />
      <SkeletonBlock $width="160px" $height="26px" />
    </Header>
    <List as="div">
      {Array.from({ length: ROW_COUNT }, (_, index) => (
        <Row key={index} as="div">
          <div>
            <SkeletonBlock $width="220px" $height="18px" />
            <Meta as="div"><SkeletonBlock $width="140px" $height="15px" /></Meta>
            <Meta as="div"><SkeletonBlock $width="90px" $height="15px" /></Meta>
          </div>
          <SkeletonBlock $width="60px" $height="15px" />
        </Row>
      ))}
    </List>
  </Card>
);

export default RecentEventsSkeleton;
