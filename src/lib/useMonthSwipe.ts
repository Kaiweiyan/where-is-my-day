// Drag the calendar with a finger (spec: 月曆 → 左右滑動). The track holds the previous, current,
// and next month side by side; moving it is done on the DOM directly so a drag doesn't re-render.

import { useLayoutEffect, useRef, type TouchEvent } from 'react';
import { decideSwipe, lockAxis, SLIDE_MS } from './swipe';

type Dir = 'next' | 'prev';

const prefersReducedMotion = () =>
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

/**
 * `onCommit` is called once a swipe should change the month; when `month` then changes, the
 * track is put back in the middle without animation, showing the new month where the old
 * neighbour was, so nothing visibly jumps.
 */
export function useMonthSwipe(month: string, onCommit: (dir: Dir) => void) {
  const viewport = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; t: number; lock: 'h' | 'v' | null } | null>(null);
  const busy = useRef(false);

  const place = (px: number, animate: boolean) => {
    const el = track.current;
    if (!el) return;
    el.style.transition = animate ? `transform ${SLIDE_MS}ms ease-out` : 'none';
    el.style.transform = `translateX(calc(-100% / 3 + ${px}px))`;
  };

  useLayoutEffect(() => {
    place(0, false);
    busy.current = false;
  }, [month]);

  const onTouchStart = (e: TouchEvent) => {
    const p = e.touches[0];
    drag.current =
      busy.current || e.touches.length !== 1
        ? null
        : { x: p.clientX, y: p.clientY, t: Date.now(), lock: null };
  };

  const onTouchMove = (e: TouchEvent) => {
    const d = drag.current;
    if (!d) return;
    const p = e.touches[0];
    const dx = p.clientX - d.x;
    d.lock ??= lockAxis(dx, p.clientY - d.y);
    if (d.lock === 'h') place(dx, false);
  };

  const onTouchEnd = (e: TouchEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    const p = e.changedTouches[0];
    const dx = p.clientX - d.x;
    if ((d.lock ?? lockAxis(dx, p.clientY - d.y)) !== 'h') return; // a scroll, not ours
    const width = viewport.current?.clientWidth || 1;
    const dir = decideSwipe(dx, width, Date.now() - d.t);
    const animate = !prefersReducedMotion();
    if (!dir) {
      place(0, animate);
      return;
    }
    if (!animate) {
      onCommit(dir);
      return;
    }
    busy.current = true;
    place(dir === 'next' ? -width : width, true);
    setTimeout(() => onCommit(dir), SLIDE_MS);
  };

  const onTouchCancel = () => {
    drag.current = null;
    place(0, true);
  };

  return { viewport, track, handlers: { onTouchStart, onTouchMove, onTouchEnd, onTouchCancel } };
}
