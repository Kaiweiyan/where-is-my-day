import { describe, expect, it } from 'vitest';
import { swipeDirection } from './swipe';

describe('swipeDirection', () => {
  it('reads left as next and right as previous', () => {
    expect(swipeDirection(-80, 10)).toBe('next');
    expect(swipeDirection(80, -10)).toBe('prev');
  });

  it('ignores short moves and mostly vertical ones', () => {
    expect(swipeDirection(-30, 0)).toBeNull();
    expect(swipeDirection(-80, 60)).toBeNull(); // 80 is not more than 1.5 × 60
    expect(swipeDirection(-100, 60)).toBe('next');
  });
});
