import { SkeletonBlock } from '../../../../components/Skeleton/Skeleton.styled';
import { Stats, Card, Label, Value } from '../IncidentStats/IncidentStats.styled';
import { List, Item, Main, Aside } from '../IncidentList/IncidentList.styled';

const ROW_COUNT = 4;
const STAT_COUNT = 4;

const IncidentsSkeleton = () => (
  <div aria-hidden="true">
    <Stats as="div">
      {Array.from({ length: STAT_COUNT }, (_, index) => (
        <Card key={index}>
          <Label as="div"><SkeletonBlock $width="55%" $height="17px" /></Label>
          <Value as="div"><SkeletonBlock $width="30%" $height="26px" /></Value>
        </Card>
      ))}
    </Stats>
    <List as="div">
      {Array.from({ length: ROW_COUNT }, (_, index) => (
        <Item key={index} as="div">
          {/* The row styles target `> a`; this one has no href, so it is not a link. */}
          <a>
            <Main as="div">
              <SkeletonBlock $width="45%" $height="18px" />
              <SkeletonBlock $width="30%" $height="16px" />
            </Main>
            <Aside as="div">
              <SkeletonBlock $width="70px" $height="22px" $radius="11px" />
              <SkeletonBlock $width="90px" $height="16px" />
            </Aside>
          </a>
        </Item>
      ))}
    </List>
  </div>
);

export default IncidentsSkeleton;
