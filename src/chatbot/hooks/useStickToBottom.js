import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

/**
 * Follows new content, until the user scrolls up or the latest [data-scroll-anchor]
 * reaches the top. That way a long answer stays readable from its first line.
 */
export function useStickToBottom(dependency) {
  const ref = useRef(null);
  const pinned = useRef(true);
  const [atBottom, setAtBottom] = useState(true);

  useEffect(() => {
    const el = ref.current;
    const onScroll = () => {
      pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
      setAtBottom(pinned.current);
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, []);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!pinned.current) return;
    const anchors = el.querySelectorAll('[data-scroll-anchor]');
    const anchor = anchors[anchors.length - 1];
    const limit = anchor
      ? el.scrollTop + anchor.getBoundingClientRect().top - el.getBoundingClientRect().top - 20
      : Infinity;
    const target = Math.min(el.scrollHeight - el.clientHeight, limit);
    if (target > el.scrollTop) el.scrollTop = target;
    setAtBottom(el.scrollHeight - el.scrollTop - el.clientHeight < 60);
  }, [dependency]);

  const scrollToBottom = useCallback((behavior = 'auto') => {
    ref.current?.scrollTo({ top: ref.current.scrollHeight, behavior });
  }, []);

  return { ref, atBottom, scrollToBottom };
}
