import { useLayoutEffect, useRef, useState } from 'react';
import { Button } from './Button.jsx';
import { StatusPill } from './StatusPill.jsx';
import { toneOf } from '../lib/status.js';
import './InlineRef.css';

/**
 * A record or job named inside a sentence. Replaces the grey code chip.
 * It reads as text and opens a small card on hover, focus or tap.
 *
 * details: { title?, status?, fields?: [{ label, value }] }
 */
export function InlineRef({ id, details, onAsk }) {
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const card = useRef(null);
  const timer = useRef();

  // Keep the card inside the conversation: flip up, or slide left, when it would be cut off.
  useLayoutEffect(() => {
    if (!open) return;
    const bounds = (root.current.closest('.cb-thread__scroll') ?? document.documentElement).getBoundingClientRect();
    const box = card.current.getBoundingClientRect();
    const anchor = root.current.getBoundingClientRect();
    const right = Math.min(bounds.right, window.innerWidth);
    const bottom = Math.min(bounds.bottom, window.innerHeight);
    card.current.style.left = `${Math.min(0, right - 12 - (anchor.left + box.width))}px`;
    card.current.dataset.side = anchor.bottom + box.height + 12 > bottom && anchor.top - box.height > Math.max(bounds.top, 0) ? 'top' : 'bottom';
  }, [open]);

  const schedule = (next, delay) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(next), delay);
  };

  if (!details && !onAsk) return <span className="cb-term">{id}</span>;

  return (
    <span
      ref={root}
      className="cb-ref"
      onPointerEnter={(event) => event.pointerType === 'mouse' && schedule(true, 180)}
      onPointerLeave={(event) => event.pointerType === 'mouse' && schedule(false, 160)}
      onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setOpen(false)}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) { event.stopPropagation(); setOpen(false); }
      }}
    >
      <button type="button" className="cb-ref__name" aria-expanded={open} onClick={() => { clearTimeout(timer.current); setOpen(true); }}>
        {id}
      </button>
      {open && (
        <span ref={card} className="cb-ref__card" role="group" aria-label={`About ${id}`}>
          <span className="cb-ref__head">
            <strong>{details?.title ?? id}</strong>
            {details?.status && <StatusPill tone={toneOf(details.status)}>{details.status}</StatusPill>}
          </span>
          {details?.fields?.map((field) => (
            <span key={field.label} className="cb-ref__field"><span>{field.label}</span>{field.value}</span>
          ))}
          {onAsk && <Button size="sm" onClick={() => { setOpen(false); onAsk(`Tell me about ${id}`); }}>Ask about this</Button>}
        </span>
      )}
    </span>
  );
}
