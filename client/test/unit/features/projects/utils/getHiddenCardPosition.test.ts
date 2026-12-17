import { expect, test } from 'vitest';
import getHiddenCardPosition from '../../../../../src/features/projects/utils/getHiddenCardPosition';

const anchor = { left: 100, right: 150, bottom: 200 };

test('opens below the button, extending to the right', () => {
  expect(getHiddenCardPosition(anchor, 200, 1000)).toEqual({ top: 204, left: 100 });
});

test('flips to the left when the card would leave the viewport', () => {
  expect(getHiddenCardPosition({ left: 900, right: 950, bottom: 200 }, 200, 1000)).toEqual({ top: 204, left: 750 });
});

test('never goes past the left edge of the viewport', () => {
  expect(getHiddenCardPosition({ left: 50, right: 80, bottom: 0 }, 400, 300).left).toBe(8);
});
