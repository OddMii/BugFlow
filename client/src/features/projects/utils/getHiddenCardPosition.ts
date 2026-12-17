const GAP = 4;
const VIEWPORT_MARGIN = 8;

interface Anchor {
  left: number;
  right: number;
  bottom: number;
}

export interface CardPosition {
  top: number;
  left: number;
}

const getHiddenCardPosition = (anchor: Anchor, cardWidth: number, viewportWidth: number): CardPosition => {
  const top = anchor.bottom + GAP;
  const fitsRight = anchor.left + cardWidth <= viewportWidth - VIEWPORT_MARGIN;
  const left = fitsRight ? anchor.left : Math.max(VIEWPORT_MARGIN, anchor.right - cardWidth);
  return { top, left };
};

export default getHiddenCardPosition;
