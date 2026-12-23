import { useState } from 'react';
import { ResultCard } from './ResultCard.jsx';
import './Comparison.css';

/**
 * Two things side by side. Differences lead, and matching rows fold away.
 *
 * columns: ['Yesterday', 'Today']
 * rows: [{ label, values: [a, b], note? }]
 */
export function Comparison({ title = 'Comparison', columns = ['Before', 'After'], rows = [] }) {
  const [showAll, setShowAll] = useState(false);
  const same = (row) => String(row.values?.[0]) === String(row.values?.[1]);
  const matching = rows.filter(same);
  const changed = rows.filter((row) => !same(row));
  const visible = showAll || !changed.length ? [...changed, ...matching] : changed;

  return (
    <ResultCard flush title={title} reference={changed.length ? `${changed.length} ${changed.length === 1 ? 'difference' : 'differences'}` : 'No differences'}
      footer={matching.length > 0 && changed.length > 0 && (
        <button type="button" className="cb-link" aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>
          {showAll ? 'Hide what is the same' : `Show ${matching.length} that ${matching.length === 1 ? 'is' : 'are'} the same`}
        </button>
      )}
    >
      <table className="cb-compare">
        <thead><tr><th><span className="cb-sr-only">Field</span></th>{columns.slice(0, 2).map((name) => <th key={name} scope="col">{name}</th>)}</tr></thead>
        <tbody>
          {visible.map((row) => (
            <tr key={row.label} data-same={same(row) || undefined}>
              <th scope="row">{row.label}</th>
              <td>{row.values?.[0] ?? 'Not available'}</td>
              <td><strong>{row.values?.[1] ?? 'Not available'}</strong>{row.note && <span>{row.note}</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ResultCard>
  );
}
