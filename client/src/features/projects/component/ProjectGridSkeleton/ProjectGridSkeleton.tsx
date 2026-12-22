import { SkeletonBlock } from '../../../../components/Skeleton/Skeleton.styled';
import { Grid } from '../ProjectGrid/ProjectGrid.styled';
import { Card, TitleRow, Description, UpdatedAt } from '../ProjectCard/ProjectCard.styled';
import { TagsArea, TagList } from '../ProjectTags/ProjectTags.styled';

const CARD_COUNT = 5;

const ProjectGridSkeleton = () => (
  <Grid aria-hidden="true">
    {Array.from({ length: CARD_COUNT }, (_, index) => (
      <Card key={index}>
        <TitleRow>
          <SkeletonBlock $width="32px" $height="32px" $radius="8px" />
          <SkeletonBlock $width="60%" $height="18px" />
        </TitleRow>
        <Description as="div">
          <SkeletonBlock $height="13px" />
          <SkeletonBlock $height="13px" />
          <SkeletonBlock $width="70%" $height="13px" />
        </Description>
        <TagsArea>
          <TagList as="div">
            <SkeletonBlock $width="64px" $height="28px" />
            <SkeletonBlock $width="64px" $height="28px" />
            <SkeletonBlock $width="64px" $height="28px" />
          </TagList>
        </TagsArea>
        <UpdatedAt as="div"><SkeletonBlock $width="120px" $height="12px" /></UpdatedAt>
      </Card>
    ))}
  </Grid>
);

export default ProjectGridSkeleton;
