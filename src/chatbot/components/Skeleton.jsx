import './Skeleton.css';

/** The outline of the component on its way, so the page does not jump when it lands. */
export function Skeleton({ shape = 'text', lines = 3, label = 'Loading' }) {
  if (shape === 'text' || shape === 'fact') {
    return (
      <div className="cb-skeleton" role="status" aria-label={label}>
        {Array.from({ length: shape === 'fact' ? 2 : lines }, (_, i) => <span key={i} style={{ width: `${[94, 100, 58][i % 3]}%` }} />)}
      </div>
    );
  }
  return (
    <div className="cb-skeleton cb-skeleton--card" role="status" aria-label={label}>
      <span className="cb-skeleton__title" />
      {shape === 'lineage' ? <Flow /> : shape === 'record' ? <Fields /> : <Rows bars={['runs', 'ranking'].includes(shape)} />}
    </div>
  );
}

const Fields = () => <div className="cb-skeleton__fields">{[0, 1, 2].map((i) => <div key={i}><span /><span /></div>)}</div>;

const Rows = ({ bars }) => (
  <div className="cb-skeleton__rows">
    {[62, 38, 80, 50].map((width, i) => <div key={width}><span /><span style={bars ? { width: `${width}%`, marginLeft: `${i * 6}%` } : undefined} /></div>)}
  </div>
);

const Flow = () => (
  <svg viewBox="0 0 640 150" aria-hidden="true">
    <path d="M60 60H150C190 60 190 20 230 20H410C450 20 450 60 490 60H580M150 60C190 60 190 100 230 100H410C450 100 450 60 490 60" />
    {[[60, 60], [240, 20], [240, 100], [400, 20], [400, 100], [580, 60]].map(([x, y]) => <g key={`${x}-${y}`}><circle cx={x} cy={y} r="6" /><rect x={x - 38} y={y + 14} width="76" height="9" rx="4" /></g>)}
  </svg>
);
