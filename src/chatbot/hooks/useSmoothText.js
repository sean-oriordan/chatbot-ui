import { useEffect, useRef, useState } from 'react';

const prefersInstant = () =>
  typeof window === 'undefined' || document.hidden || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Only prose is paced. Inside a fence or a table row, jump straight past it. */
function skipData(text, position) {
  const before = text.slice(0, position);
  if ((before.match(/^\s*```/gm) ?? []).length % 2 === 1) {
    const close = text.slice(position).search(/^\s*```\s*$/m);
    return close < 0 ? text.length : Math.min(text.length, text.indexOf('```', position + close) + 3);
  }
  if (/^\s*\|/.test(before.slice(before.lastIndexOf('\n') + 1))) {
    const end = text.indexOf('\n', position);
    return end < 0 ? text.length : end + 1;
  }
  return position;
}

/**
 * Model text arrives in uneven bursts. This releases it at a steady pace that
 * speeds up when it falls behind. Returns the text to show and whether more is due.
 */
export function useSmoothText(text, streaming) {
  // Text that was already complete on first render (history) appears at once.
  const [length, setLength] = useState(streaming ? 0 : text.length);
  const target = useRef(text.length);
  target.current = text.length;
  const latest = useRef(text);
  latest.current = text;
  const behind = length < text.length;

  useEffect(() => {
    if (!behind) return undefined;
    let frame;
    let last = performance.now();
    const tick = (now) => {
      const elapsed = now - last;
      last = now;
      setLength((current) => {
        if (prefersInstant()) return target.current;
        const backlog = target.current - current;
        const next = Math.min(target.current, current + Math.max(1, Math.round((backlog * elapsed) / 220)));
        return skipData(latest.current, next);
      });
      frame = requestAnimationFrame(tick);
    };
    // rAF pauses in background tabs, so catch up at once there.
    if (prefersInstant()) setLength(target.current);
    else frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [behind, text.length]);

  return [text.slice(0, length), streaming || behind];
}
