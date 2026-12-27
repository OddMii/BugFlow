import { SkeletonBlock } from '../../../../components/Skeleton/Skeleton.styled';
import { Badges, Card, Columns, Title } from '../IncidentDetails/IncidentDetails.styled';

const IncidentDetailsSkeleton = () => (
  <div aria-hidden="true">
    <SkeletonBlock $width="260px" $height="16px" />
    <Title as="div"><SkeletonBlock $width="45%" $height="22px" /></Title>
    <Badges>
      <SkeletonBlock $width="100px" $height="24px" />
      <SkeletonBlock $width="80px" $height="24px" />
      <SkeletonBlock $width="80px" $height="24px" />
    </Badges>
    <Columns>
      <div>
        <Card as="div"><SkeletonBlock $height="90px" /></Card>
        <Card as="div"><SkeletonBlock $height="140px" /></Card>
      </div>
      <Card as="div"><SkeletonBlock $height="180px" /></Card>
    </Columns>
  </div>
);

export default IncidentDetailsSkeleton;
