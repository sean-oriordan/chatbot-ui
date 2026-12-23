import { useState } from 'react';
import { humanise, toneOf } from '../lib/status.js';
import { ResultCard } from './ResultCard.jsx';
import './RunTimeline.css';

/**
 * When each run started and finished, on one clock.
 *
 * runs: [{ id, label?, start: 'HH:MM', end?: 'HH:MM', status? }] with the earliest first.
 *   Times earlier than the first start are read as the next day. A run with no end is still going.
 * deadline: { time: 'HH:MM', label? }   now: 'HH:MM' for unfinished runs
 */
export function RunTimeline({ title = 'Run times', runs = [], deadline, now, onAsk }) {
  const [active, setActive] = useState(null);
  const origin = minutes(runs[0]?.start);
  if (origin == null) return null;

  const at = (time) => {
    const value = minutes(time);
    return value == null ? null : value < origin ? value + 1440 : value;
  };
  const known = runs.flatMap((run) => [at(run.start), at(run.end)]).concat(at(deadline?.time), at(now)).filter((value) => value != null);
  const step = [15, 30, 60, 120, 240].find((size) => (Math.max(...known) - origin) / size <= 6) ?? 360;
  const from = Math.floor(origin / step) * step;
  const to = Math.max(from + step, Math.ceil((Math.max(...known) + 1) / step) * step);
  const place = (value) => `${((value - from) / (to - from)) * 100}%`;
  const ticks = Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step);
  const limit = at(deadline?.time);

  return (
    <ResultCard title={title} reference={`${clock(origin)} to ${clock(Math.max(...runs.flatMap((run) => [at(run.start), at(run.end) ?? at(now)]).filter((v) => v != null)))}`}>
      <div className="cb-runs">
        <div className="cb-runs__axis" aria-hidden="true">
          <div>{ticks.map((tick) => <span key={tick} style={{ left: place(tick) }}>{clock(tick)}</span>)}</div>
        </div>
        <ol className="cb-runs__rows">
          {runs.map((run) => {
            const start = at(run.start);
            const end = at(run.end) ?? at(now) ?? to;
            const length = duration(end - start);
            const late = limit != null && end > limit;
            const words = `${humanise(run.status) || (run.end ? 'Finished' : 'Running')}, ${run.start} to ${run.end ?? 'now'}, ${length}${late ? ', past the deadline' : ''}`;
            const tone = toneOf(run.status);
            const flagged = tone === 'negative' || tone === 'warning' || tone === 'info';
            const Tag = onAsk ? 'button' : 'div';
            return (
              <li key={run.id} data-tone={tone}>
                <Tag
                  {...(onAsk && { type: 'button', onClick: () => onAsk(`Tell me about ${run.id}`) })}
                  className="cb-runs__row"
                  onPointerEnter={() => setActive(run.id)}
                  onPointerLeave={() => setActive(null)}
                  onFocus={() => setActive(run.id)}
                  onBlur={() => setActive(null)}
                >
                  <span className="cb-runs__label">{run.label ?? run.id}</span>
                  <span className="cb-sr-only">{words}</span>
                  <span className="cb-runs__track" aria-hidden="true">
                    {ticks.map((tick) => <i key={tick} style={{ left: place(tick) }} />)}
                    <span className="cb-runs__bar" data-open={!run.end || undefined} style={{ left: place(start), width: `max(5px, ${((end - start) / (to - from)) * 100}%)` }} />
                    {active === run.id && <span className="cb-runs__tip" data-end={start - from > (to - from) / 2 || undefined} style={start - from > (to - from) / 2 ? { right: `calc(100% - ${place(end)})` } : { left: place(start) }}>{words}</span>}
                  </span>
                  <span className="cb-runs__length" aria-hidden="true">{flagged && <b>{humanise(run.status)}</b>}<span>{length}</span></span>
                </Tag>
              </li>
            );
          })}
        </ol>
        {limit != null && (
          <div className="cb-runs__deadline"><div><span style={{ left: place(limit) }}><b>{deadline.label ?? 'Deadline'} {deadline.time}</b></span></div></div>
        )}
      </div>
    </ResultCard>
  );
}

function minutes(time) {
  const match = /^(\d{1,2}):(\d{2})/.exec(time ?? '');
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}
const clock = (value) => `${String(Math.floor(value / 60) % 24).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;
const duration = (value) => (value < 60 ? `${value} min` : `${Math.floor(value / 60)} h ${value % 60 ? `${value % 60} min` : ''}`.trim());
