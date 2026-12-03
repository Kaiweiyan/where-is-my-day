import { describe, expect, it } from 'vitest';
import { decideSwipe, lockAxis, resist } from './swipe';

describe('lockAxis', () => {
  it('waits for 8px, then picks the dominant direction', () => {
    expect(lockAxis(5, 3)).toBeNull();
    expect(lockAxis(-12, 4)).toBe('h');
    expect(lockAxis(6, -20)).toBe('v');
  });
});

describe('decideSwipe', () => {
  it('changes month past a quarter of the width', () => {
    expect(decideSwipe(-90, 320, 1000)).toBe('next');
    expect(decideSwipe(90, 320, 1000)).toBe('prev');
  });

  it('snaps back on a short, slow drag', () => {
    expect(decideSwipe(-60, 320, 1000)).toBeNull();
  });

  it('accepts a short but quick flick, not a tiny one', () => {
    expect(decideSwipe(-40, 320, 50)).toBe('next'); // 0.8 px/ms
    expect(decideSwipe(-20, 320, 10)).toBeNull(); // under 30px
  });
});

describe('resist', () => {
  it('follows the finger fully when there is a page that way', () => {
    expect(resist(-90, false, true)).toBe(-90);
    expect(resist(90, true, false)).toBe(90);
  });

  it('moves a third as far towards a side with no page', () => {
    expect(resist(90, false, true)).toBe(30);
    expect(resist(-90, true, false)).toBe(-30);
  });
});
