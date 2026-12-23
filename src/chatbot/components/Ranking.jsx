import { useState } from 'react';
import { ResultCard } from './ResultCard.jsx';
import './Ranking.css';

/**
 * Which are biggest? Bars on one scale, largest first, with every value written out.
 *
 * items: [{ label, value: number, note? }]   unit: 'min'   highlight: label to emphasise
 */
export function Ranking({ title = 'Ranking', items = [], unit = '', highlight, limit = 6, onAsk }) {
  const [all, setAll] = useState(false);
  const sorted = items.filter((item) => Number.isFinite(item.value)).sort((a, b) => b.value - a.value);
  const max = Math.max(...sorted.map((item) => item.value), 0) || 1;
  const shown = all ? sorted : sorted.filter((item, i) => i < limit || item.label === highlight);

  return (
    <ResultCard title={title} reference={unit ? `in ${unit}` : undefined}
      footer={(all || shown.length < sorted.length) && sorted.length > limit && <button type="button" className="cb-link" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${sorted.length}`}</button>}
    >
      <ol className="cb-rank">
        {shown.map((item) => {
          const Tag = onAsk ? 'button' : 'div';
          return (
            <li key={item.label} data-highlight={highlight === item.label || undefined}>
              <Tag {...(onAsk && { type: 'button', onClick: () => onAsk(`Tell me about ${item.label}`) })}>
                <span className="cb-rank__label">{item.label}{item.note && <span>{item.note}</span>}</span>
                <span className="cb-rank__track" aria-hidden="true"><i style={{ width: `${(Math.max(0, item.value) / max) * 100}%` }} /></span>
                <span className="cb-rank__value">{item.value.toLocaleString('en-US')}</span>
              </Tag>
            </li>
          );
        })}
      </ol>
    </ResultCard>
  );
}
