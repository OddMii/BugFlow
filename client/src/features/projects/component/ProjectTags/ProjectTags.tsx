import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import getHiddenCardPosition from '../../utils/getHiddenCardPosition';
import type { CardPosition } from '../../utils/getHiddenCardPosition';
import { TagsArea, TagList, Tag, MoreButton, HiddenTagsCard, Measure } from './ProjectTags.styled';

const TAG_GAP = 6;

const ProjectTags = ({ technologies }: { technologies: string[] }) => {
  const areaRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const [visibleCount, setVisibleCount] = useState(technologies.length);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const cardRef = useRef<HTMLUListElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState<CardPosition | null>(null);
  const hiddenTags = technologies.slice(visibleCount);

  useLayoutEffect(() => {
    const area = areaRef.current;
    const measure = measureRef.current;
    if (!area || !measure) return;

    const update = () => {
      const widths = Array.from(measure.children, (child) => (child as HTMLElement).offsetWidth);
      const buttonWidth = widths.pop() ?? 0;
      const total = widths.reduce((sum, width) => sum + width + TAG_GAP, -TAG_GAP);

      if (total <= area.clientWidth) {
        setVisibleCount(widths.length);
        return;
      }

      let used = buttonWidth;
      let count = 0;
      while (count < widths.length && used + widths[count] + TAG_GAP <= area.clientWidth) {
        used += widths[count] + TAG_GAP;
        count++;
      }
      setVisibleCount(count);
    };

    update();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(update);
    observer.observe(area);
    observer.observe(measure);
    return () => observer.disconnect();
  }, [technologies]);

  useLayoutEffect(() => {
    const button = buttonRef.current;
    const card = cardRef.current;
    if (!isOpen || !button || !card) {
      setPosition(null);
      return;
    }
    const place = () => setPosition(getHiddenCardPosition(button.getBoundingClientRect(), card.offsetWidth, window.innerWidth));
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [isOpen, hiddenTags.length]);

  useEffect(() => {
    if (!isOpen) return;
    const handleClick = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!areaRef.current?.contains(target) && !cardRef.current?.contains(target)) setIsOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('click', handleClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('click', handleClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <TagsArea ref={areaRef}>
      <TagList>
        {technologies.slice(0, visibleCount).map((technology) => (
          <Tag key={technology}>{technology}</Tag>
        ))}
        {hiddenTags.length > 0 && (
          <li>
            <MoreButton ref={buttonRef} type="button" aria-expanded={isOpen} onClick={() => setIsOpen((open) => !open)}>
              +{hiddenTags.length}
            </MoreButton>
          </li>
        )}
      </TagList>
      {isOpen && hiddenTags.length > 0 && createPortal(
        <HiddenTagsCard ref={cardRef} $top={position?.top ?? 0} $left={position?.left ?? 0} $ready={position !== null}>
          {hiddenTags.map((technology) => (
            <Tag key={technology}>{technology}</Tag>
          ))}
        </HiddenTagsCard>,
        document.body
      )}
      <Measure aria-hidden="true">
        <div ref={measureRef}>
          {technologies.map((technology) => (
            <Tag as="span" key={technology}>{technology}</Tag>
          ))}
          <MoreButton as="span">+{technologies.length}</MoreButton>
        </div>
      </Measure>
    </TagsArea>
  );
};

export default ProjectTags;
