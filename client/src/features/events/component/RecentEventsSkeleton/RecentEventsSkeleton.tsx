import { SkeletonBlock } from '../../../../components/Skeleton/Skeleton.styled';
import { Card, Header, Info, List, Meta, Row } from '../RecentEvents/RecentEvents.styled';

const ROW_COUNT = 3;

const RecentEventsSkeleton = () => (
  <Card as="div" aria-hidden="true">
    <Header>
      <SkeletonBlock $width="130px" $height="20px" />
      <SkeletonBlock $width="90px" $height="18px" />
    </Header>
    <List as="div">
      {Array.from({ length: ROW_COUNT }, (_, index) => (
        <Row key={index} as="div">
          <SkeletonBlock $width="16px" $height="16px" />
          <Info>
            <SkeletonBlock $width="220px" $height="18px" />
            <Meta as="div"><SkeletonBlock $width="140px" $height="15px" /></Meta>
            <Meta as="div"><SkeletonBlock $width="90px" $height="15px" /></Meta>
          </Info>
          <SkeletonBlock $width="60px" $height="15px" />
        </Row>
      ))}
    </List>
  </Card>
);

export default RecentEventsSkeleton;
