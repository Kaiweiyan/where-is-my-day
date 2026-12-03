// Horizontal swipe detection (spec: 月曆 → 左右滑動).

export const SWIPE_MIN_PX = 50;
const DOMINANCE = 1.5;

/**
 * 'next' for a leftward swipe, 'prev' for a rightward one, null when the move was too short or
 * mostly vertical (that is someone scrolling).
 */
export function swipeDirection(dx: number, dy: number): 'next' | 'prev' | null {
  if (Math.abs(dx) < SWIPE_MIN_PX || Math.abs(dx) <= Math.abs(dy) * DOMINANCE) return null;
  return dx < 0 ? 'next' : 'prev';
}
