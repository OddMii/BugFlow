import { SkeletonBlock } from '../../../../components/Skeleton/Skeleton.styled';
import { Card, Header, Info, List, Row } from '../ApiKeysPanel/ApiKeysPanel.styled';

const ROW_COUNT = 2;

const ApiKeysSkeleton = () => (
  <Card as="div" aria-hidden="true">
    <Header>
      <SkeletonBlock $width="90px" $height="20px" />
      <SkeletonBlock $width="125px" $height="38px" $radius="8px" />
    </Header>
    <List as="div">
      {Array.from({ length: ROW_COUNT }, (_, index) => (
        <Row key={index} as="div">
          <Info>
            <SkeletonBlock $width="140px" $height="18px" />
            <SkeletonBlock $width="170px" $height="15px" />
            <SkeletonBlock $width="150px" $height="16px" />
            <SkeletonBlock $width="130px" $height="16px" />
          </Info>
          <SkeletonBlock $width="60px" $height="24px" />
        </Row>
      ))}
    </List>
  </Card>
);

export default ApiKeysSkeleton;
