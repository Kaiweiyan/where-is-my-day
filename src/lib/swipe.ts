// Swipe rules shared by the calendar (spec: 月曆 → 左右滑動) and the tabs (spec: 版面 → 分頁左右滑動).

export const LOCK_PX = 8;
const DISTANCE_RATIO = 0.25;
const FLICK_PX = 30;
const FLICK_PX_PER_MS = 0.4;
export const SLIDE_MS = 220;

/** Which way a touch is going, once it has moved far enough to tell. */
export function lockAxis(dx: number, dy: number): 'h' | 'v' | null {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < LOCK_PX) return null;
  return Math.abs(dx) > Math.abs(dy) ? 'h' : 'v';
}

/**
 * On release of a horizontal drag: 'next' (dragged left) or 'prev' (dragged right) when it went
 * past a quarter of the width or was a quick flick; null to snap back.
 */
export function decideSwipe(dx: number, width: number, ms: number): 'next' | 'prev' | null {
  const far = Math.abs(dx) > width * DISTANCE_RATIO;
  const flick = Math.abs(dx) >= FLICK_PX && Math.abs(dx) / Math.max(ms, 1) > FLICK_PX_PER_MS;
  if (!far && !flick) return null;
  return dx < 0 ? 'next' : 'prev';
}

/** Tab swipes ignore touches that start this close to a screen edge (Safari's back gesture). */
export const EDGE_PX = 20;

/** Where there is no page to go to, the page follows the finger only this much. */
const RESIST = 1 / 3;

/** How far the page moves for a drag of `dx`, slowed down towards a side with no page. */
export function resist(dx: number, hasPrev: boolean, hasNext: boolean): number {
  return (dx > 0 && !hasPrev) || (dx < 0 && !hasNext) ? dx * RESIST : dx;
}
