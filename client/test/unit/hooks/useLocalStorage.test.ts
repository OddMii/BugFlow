import { act, renderHook } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import useLocalStorage from '../../../../../src/features/projects/hooks/useLocalStorage';

const isNumber = (value: unknown): value is number => typeof value === 'number';
const render = () => renderHook(() => useLocalStorage('count', 1, isNumber));

test('starts with the initial value without saving it', () => {
  const { result } = render();

  expect(result.current[0]).toBe(1);
  expect(window.localStorage.getItem('count')).toBeNull();
});

test('saves a change and restores it on the next mount', () => {
  const first = render();
  act(() => first.result.current[1](5));
  first.unmount();

  expect(render().result.current[0]).toBe(5);
});

test.each(['not json', '"text"'])('ignores the unusable stored value %s', (stored) => {
  window.localStorage.setItem('count', stored);

  expect(render().result.current[0]).toBe(1);
});

test('keeps working when storage rejects the write', () => {
  const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('quota');
  });
  const { result } = render();

  act(() => result.current[1](2));

  expect(result.current[0]).toBe(2);
  setItem.mockRestore();
});
