import { useState } from 'react';
import { humanise, toneOf } from '../lib/status.js';
import { ResultCard } from './ResultCard.jsx';
import './Overview.css';

const ORDER = ['negative', 'warning', 'info', 'neutral', 'positive'];
const SHOWN = 5;

/**
 * The state of many things at once: one square each, problems first and named.
 *
 * groups: [{ status, count, items?: [name] }]   noun: 'job'
 */
export function Overview({ title, groups = [], noun = 'job', onAsk }) {
  const sorted = [...groups].sort((a, b) => ORDER.indexOf(toneOf(a.status)) - ORDER.indexOf(toneOf(b.status)));
  const [picked, setPicked] = useState(null);
  const total = groups.reduce((sum, group) => sum + group.count, 0);
  // Above this many, each square stands for several items.
  const scale = Math.max(1, Math.ceil(total / 300));

  return (
    <ResultCard title={title ?? 'Overview'} reference={`${total.toLocaleString('en-US')} ${noun}${total === 1 ? '' : 's'}`}>
      <div className="cb-overview__cells" aria-hidden="true">
        {sorted.flatMap((group) => Array.from({ length: Math.ceil(group.count / scale) }, (_, i) => (
          <i key={`${group.status}-${i}`} data-tone={toneOf(group.status)} data-dim={(picked && picked !== group.status) || undefined} title={group.items?.[i] ?? humanise(group.status)} />
        )))}
      </div>
      {scale > 1 && <p className="cb-overview__note">Each square is about {scale} {noun}s.</p>}
      <ul className="cb-overview__groups">
        {sorted.map((group) => (
          <li key={group.status} data-tone={toneOf(group.status)} onPointerEnter={() => setPicked(group.status)} onPointerLeave={() => setPicked(null)}>
            <span className="cb-overview__count">{group.count.toLocaleString('en-US')}</span>
            <span className="cb-overview__status">{humanise(group.status)}</span>
            <Names items={group.items} count={group.count} onAsk={onAsk} />
          </li>
        ))}
      </ul>
    </ResultCard>
  );
}

function Names({ items = [], count, onAsk }) {
  const [all, setAll] = useState(false);
  const shown = all ? items : items.slice(0, SHOWN);
  const unnamed = count - items.length;
  return (
    <span className="cb-overview__names">
      {shown.map((item) => (onAsk
        ? <button key={item} type="button" className="cb-link" onClick={() => onAsk(`Tell me about ${item}`)}>{item}</button>
        : <span key={item}>{item}</span>))}
      {items.length > SHOWN && <button type="button" className="cb-link" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `${items.length - SHOWN} more`}</button>}
      {items.length > 0 && unnamed > 0 && <span>and {unnamed.toLocaleString('en-US')} not named</span>}
    </span>
  );
}
