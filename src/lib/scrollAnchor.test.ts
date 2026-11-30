import { describe, expect, it } from 'vitest';
import { pickAnchor } from './scrollAnchor';

describe('pickAnchor', () => {
  it('picks the first card still on screen, with its distance from the top', () => {
    const cards = [
      { id: 'a', top: -500, bottom: -40 }, // scrolled past
      { id: 'b', top: -30, bottom: 200 }, // partly visible
      { id: 'c', top: 212, bottom: 400 },
    ];
    expect(pickAnchor(cards)).toEqual({ id: 'b', offset: -30 });
  });

  it('returns null when every card is above the screen or there are none', () => {
    expect(pickAnchor([{ id: 'a', top: -100, bottom: -1 }])).toBeNull();
    expect(pickAnchor([])).toBeNull();
  });
});
