import { useMemo, useState } from 'react';
import { Icon } from './Icon.jsx';
import { ResultCard } from './ResultCard.jsx';
import { StatusPill } from './StatusPill.jsx';
import { humanise, toneOf } from '../lib/status.js';
import './DataTable.css';

/**
 * Sortable results table.
 *
 * columns: [{ key, label, align?: 'end', type?: 'status' | 'number', render?: (value, row) => node }]
 *   'status' cells expect { label, tone } or a plain word. 'number' cells expect a raw number.
 *   'numeric' cells are text such as "1,204" or "38%": shown as written, sorted as numbers.
 *   'bar' cells are raw numbers drawn on one scale, with an optional `unit` on the column.
 * sort: { key, descending? } to start sorted
 * rows: objects keyed by column, each with a unique `id`
 * onRowSelect: optional. When given, the first column becomes a button.
 */
export function DataTable({ title, columns, rows, onRowSelect, emptyText = 'No matching records.', footer, sort: initialSort }) {
  const [sort, setSort] = useState(initialSort ?? null);

  const sorted = useMemo(() => {
    if (!sort) return rows;
    const numeric = columns.find((column) => column.key === sort.key)?.type === 'numeric';
    const direction = sort.descending ? -1 : 1;
    return [...rows].sort((a, b) => direction * compare(a[sort.key], b[sort.key], numeric));
  }, [columns, rows, sort]);

  const toggleSort = (key) =>
    setSort((current) => (current?.key === key ? { key, descending: !current.descending } : { key, descending: false }));

  return (
    <ResultCard
      flush
      title={title ?? 'Results'}
      reference={`${rows.length} ${rows.length === 1 ? 'record' : 'records'}`}
      footer={footer}
    >
      {rows.length === 0 ? (
        <p className="cb-table__empty">{emptyText}</p>
      ) : (
        <div className="cb-table__scroll" tabIndex={0} role="region" aria-label={`${title ?? 'Results'}, scrollable table`}>
          <table className="cb-table">
            <thead>
              <tr>
                {columns.map((column) => {
                  const active = sort?.key === column.key;
                  return (
                    <th
                      key={column.key}
                      scope="col"
                      data-align={alignOf(column)}
                      aria-sort={active ? (sort.descending ? 'descending' : 'ascending') : undefined}
                    >
                      <button type="button" onClick={() => toggleSort(column.key)}>
                        {column.label}
                        <Icon name={active && sort.descending ? 'arrowDown' : 'arrowUp'} size={12} data-active={active || undefined} />
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {sorted.map((row) => (
                <tr key={row.id ?? row[columns[0].key]}>
                  {columns.map((column, i) => (
                    <td key={column.key} data-align={alignOf(column)}>
                      {i === 0 && onRowSelect ? (
                        <button type="button" className="cb-table__link" onClick={() => onRowSelect(row)}>
                          {renderCell(column, row, rows)}
                        </button>
                      ) : (
                        renderCell(column, row, rows)
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </ResultCard>
  );
}

const alignOf = (column) => column.align ?? (/^num/.test(column.type) ? 'end' : undefined);

function renderCell(column, row, rows) {
  const value = row[column.key];
  if (column.render) return column.render(value, row);
  if (value == null) return 'Not available';
  if (column.type === 'status') {
    const label = value.label ?? humanise(value);
    return <StatusPill tone={value.tone ?? toneOf(label)}>{label}</StatusPill>;
  }
  if (column.type === 'bar') {
    const max = Math.max(...rows.map((other) => Number(other[column.key]) || 0)) || 1;
    return (
      <span className="cb-table__bar">
        <span>{value.toLocaleString('en-US')}{column.unit && ` ${column.unit}`}</span>
        <i aria-hidden="true"><b style={{ width: `${(Math.max(0, value) / max) * 100}%` }} /></i>
      </span>
    );
  }
  if (column.type === 'number') return value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return value;
}

const toNumber = (value) => (value == null ? null : Number(String(value).replace(/[^\d.-]/g, '')));

function compare(a, b, numeric) {
  const left = numeric ? toNumber(a) : a?.label ?? a;
  const right = numeric ? toNumber(b) : b?.label ?? b;
  if (left == null || right == null) return (left == null) - (right == null);
  if (typeof left === 'number' && typeof right === 'number') return left - right;
  return String(left).localeCompare(String(right), undefined, { numeric: true });
}
