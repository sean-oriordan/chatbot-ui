import { useEffect, useRef, useState } from 'react';
import './agent-ui.css';

/* Small parts and hooks that the components share. React is the only dependency. */

const PATHS = {
  tick: 'M3.5 8.500 6.700 11.700 12.500 4.800', x: 'm4 4 8 8M12 4l-8 8', chev: 'm4.500 6.500 3.500 3.500 3.500-3.500', left: 'M9.500 4 5.500 8l4 4', right: 'M6.500 4l4 4-4 4', up: 'M8 13V3.500M4 7.500l4-4 4 4', down: 'M8 3v9.500M4 8.500l4 4 4-4', arrow: 'M3 8h10M9 4l4 4-4 4',
  spark: 'M8 1.800 9.500 6.500 14.200 8 9.500 9.500 8 14.200 6.500 9.500 1.800 8 6.500 6.500z', search: 'M7 12A5 5 0 1 0 7 2a5 5 0 0 0 0 10ZM10.700 10.700 14 14', doc: 'M4 1.800h5l3 3v9.400H4zM9 1.800v3h3', table: 'M2 3h12v10H2zM2 6.500h12M6.500 6.500V13', edit: 'M3 13l.7-3L11 2.700l2.300 2.300L6 12.300z', clip: 'M12.500 7.500 8 12a3 3 0 0 1-4.200-4.200L8.500 3a2 2 0 0 1 2.900 2.900l-4.600 4.600a.9.900 0 0 1-1.300-1.300l4-4',
  clock: 'M8 14A6 6 0 1 0 8 2a6 6 0 0 0 0 12ZM8 4.800V8l2.300 1.500', chat: 'M2 3h12v8H7l-3 2.700V11H2z', mic: 'M8 10a2.300 2.300 0 0 0 2.300-2.300v-3.400a2.300 2.300 0 0 0-4.600 0v3.400A2.300 2.300 0 0 0 8 10ZM3.500 7.500a4.500 4.500 0 0 0 9 0M8 12v2.200', pause: 'M5.500 3.500v9M10.500 3.500v9', play: 'M5 3.200v9.600L12.500 8z', stop: 'M4.500 4.500h7v7h-7z', plus: 'M8 3v10M3 8h10', undo: 'M3 6h6.500a3.500 3.500 0 0 1 0 7H6M5.800 3 3 6l2.800 3', chart: 'M2.500 13.500h11M4.500 11V8M8 11V3.500M11.500 11V6', people: 'M6 7.500A2.300 2.300 0 1 0 6 3a2.300 2.300 0 0 0 0 4.500ZM2 13c0-2.200 1.800-3.500 4-3.500s4 1.300 4 3.500M10.500 3.300a2.200 2.200 0 0 1 0 4M11.500 9.700c1.500.4 2.500 1.500 2.500 3.300', bolt: 'M8.800 1.800 3.500 9h4l-.5 5.200L12.500 7h-4z', send: 'M14 2 7 9M14 2 9.500 14 7 9 2 6.500z',
};
export const Icon = ({ name, size = 16 }) => <svg className="ag-icon" viewBox="0 0 16 16" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.500" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={PATHS[name]} /></svg>;

/** Counts up from 0 to `length`, waiting `ms` (a number, or a function of the index) before each step. */
export function useSequence(length, ms = 700, playing = true) {
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (!playing || at >= length) return undefined;
    const timer = setTimeout(() => setAt(at + 1), typeof ms === 'function' ? ms(at) : ms);
    return () => clearTimeout(timer);
  }, [at, length, playing]); // eslint-disable-line react-hooks/exhaustive-deps
  return [at, setAt];
}

/** Seconds since `running` became true. Holds its value when it stops. */
export function useElapsed(running) {
  const [seconds, setSeconds] = useState(0); const kept = useRef(0);
  useEffect(() => {
    if (!running) return undefined;
    const from = Date.now() - kept.current * 1000;
    const timer = setInterval(() => { kept.current = (Date.now() - from) / 1000; setSeconds(kept.current); }, 100);
    return () => clearInterval(timer);
  }, [running]);
  return seconds;
}

/** Opens and closes at its natural height. What is closed cannot be tabbed into. */
export const Collapse = ({ open, children }) => <div className="ag-collapse" data-open={open || undefined} ref={(el) => { if (el) el.inert = !open; }}><div>{children}</div></div>;

/** Text with a light passing through it, for work in progress. */
export const Shimmer = ({ children }) => <span className="ag-shimmer">{children}</span>;

export const Ring = ({ value = null, size = 18, children }) => (
  <span className="ag-ring" data-spin={value === null || undefined} style={{ width: size, height: size }}>
    <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8" /><circle cx="10" cy="10" r="8" pathLength="100" strokeDasharray={`${value === null ? 28 : value} 100`} /></svg>{children && <b>{children}</b>}
  </span>
);

/** The mark for one step: waiting, working, done or failed. */
export const State = ({ is }) => <span className="ag-state" data-is={is}>{is === 'working' ? <Ring /> : is === 'done' ? <Icon name="tick" size={12} /> : is === 'failed' ? <Icon name="x" size={11} /> : null}</span>;

/** A choice of a few, with a thumb that slides between them. */
export function Segmented({ options, value, onChange, label }) {
  const at = options.indexOf(value);
  return (
    <div className="ag-seg" role="group" aria-label={label} style={{ '--n': options.length, '--at': at }}>
      <i aria-hidden="true" />{options.map((o) => <button type="button" key={o} aria-pressed={o === value} onClick={() => onChange(o)}>{o}</button>)}
    </div>
  );
}

/** Closes on Escape or a press outside `box`. */
export function useDismiss(open, close, box) {
  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => { if (e.type === 'keydown' ? e.key === 'Escape' : !box.current?.contains(e.target)) close(); };
    addEventListener('pointerdown', away); addEventListener('keydown', away);
    return () => { removeEventListener('pointerdown', away); removeEventListener('keydown', away); };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
}

/** A button that opens a list of options. */
export function Pick({ value, options, onChange, label, tone, up }) {
  const [open, setOpen] = useState(false); const box = useRef(null);
  useDismiss(open, () => setOpen(false), box);
  return (
    <span className="ag-pick" ref={box} data-tone={tone}>
      <button type="button" aria-expanded={open} aria-label={`${label}: ${value}`} onClick={() => setOpen(!open)}><span key={value}>{value}</span><Icon name="chev" size={12} /></button>
      {open && <span className="ag-menu" data-up={up || undefined}>{options.map((o) => <button type="button" key={o} aria-pressed={o === value} onClick={() => { onChange(o); setOpen(false); }}>{o}{o === value && <Icon name="tick" size={14} />}</button>)}</span>}
    </span>
  );
}

const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export { reduced };
