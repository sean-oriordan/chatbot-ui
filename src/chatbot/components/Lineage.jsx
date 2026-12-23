import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { buildGraph, layoutColumns, connected } from '../lib/graph.js';
import { humanise, toneOf } from '../lib/status.js';
import { cx } from './cx.js';
import { Icon } from './Icon.jsx';
import { ResultCard } from './ResultCard.jsx';
import { StatusPill } from './StatusPill.jsx';
import './Lineage.css';

const MAP = { minPitch: 104, maxPitch: 190, row: 68, dot: 13, pad: 6 };
const MAP_LIMIT = 40;

/**
 * Jobs that depend on other jobs, drawn as stops on a line. Select one to trace what
 * it needs and what waits on it. Tree expands the same flow step by step.
 * A flow too big to draw whole shows only the jobs linked to the one in question.
 *
 * nodes: [{ id, label?, status?, time?, dependsOn?: [id] }]
 * focus: id to select first, such as the job that failed
 */
export function Lineage({ title = 'Job lineage', nodes = [], focus, view: initialView, noun = 'job', onAsk }) {
  const graph = useMemo(() => buildGraph(nodes), [nodes]);
  const large = nodes.length > MAP_LIMIT;
  const [selected, setSelected] = useState(graph.byId.has(focus) ? focus : null);
  const [centre, setCentre] = useState(selected);
  const [view, setView] = useState(initialView ?? (large && !selected ? 'tree' : 'map'));
  const [query, setQuery] = useState('');

  const matches = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return null;
    return [...graph.byId.values()].filter((node) => `${node.id} ${node.label ?? ''}`.toLowerCase().includes(term)).map((node) => node.id);
  }, [graph, query]);

  const upstream = useMemo(() => (selected ? graph.upstream(selected) : new Set()), [graph, selected]);
  const downstream = useMemo(() => (selected ? graph.downstream(selected) : new Set()), [graph, selected]);
  const show = (id) => { setSelected(id); if (id) setCentre(id); };
  const select = (id) => show(id === selected ? null : id);

  const hub = centre ?? graph.roots[0];
  const drawn = useMemo(() => (large && hub ? buildGraph(connected(graph, hub, MAP_LIMIT)) : graph), [graph, large, hub]);

  const shared = { selected, upstream, downstream, matches, onSelect: select };
  const node = graph.byId.get(selected);
  const many = (count) => `${count.toLocaleString('en-US')} ${noun}${count === 1 ? '' : 's'}`;

  return (
    <ResultCard
      title={title}
      reference={large && view === 'map' ? `${drawn.byId.size} of ${many(nodes.length)}, around ${graph.byId.get(hub)?.label ?? hub}` : many(nodes.length)}
      status={(
        <div className="cb-lineage__tools">
          <label className="cb-lineage__search">
            <Icon name="search" size={14} />
            <input
              type="search"
              value={query}
              placeholder={`Find a ${noun}`}
              aria-label={`Find a ${noun}`}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== 'Enter' || !matches?.length) return;
                event.preventDefault();
                // Enter steps through the matches.
                show(matches[(matches.indexOf(selected) + 1) % matches.length]);
              }}
            />
            {matches && <span role="status">{matches.length ? `${matches.length} found` : 'None'}</span>}
          </label>
          <div className="cb-lineage__views" role="group" aria-label="Layout">
            {['map', 'tree'].map((name) => (
              <button key={name} type="button" aria-pressed={view === name} onClick={() => setView(name)}>{name === 'map' ? 'Map' : 'Tree'}</button>
            ))}
          </div>
        </div>
      )}
    >
      {view === 'map' ? <LineageMap {...shared} graph={drawn} /> : <LineageTree {...shared} graph={graph} />}

      <div className="cb-lineage__detail" aria-live="polite">
        {node ? (
          <>
            <strong>{node.label ?? node.id}</strong>
            {node.status && <StatusPill tone={toneOf(node.status)}>{humanise(node.status)}{node.time && `, ${node.time}`}</StatusPill>}
            <span>
              {upstream.size ? `Needs ${many(upstream.size)} first.` : 'Starts the flow.'}
              {' '}
              {downstream.size ? `${many(downstream.size)} ${downstream.size === 1 ? 'waits' : 'wait'} on it.` : 'Nothing waits on it.'}
            </span>
            {onAsk && <button type="button" className="cb-link" onClick={() => onAsk(`Tell me about ${node.id}`)}>Ask about this</button>}
          </>
        ) : (
          <span>Select a {noun} to trace what it needs and what waits on it.</span>
        )}
      </div>
    </ResultCard>
  );
}

/** Finished work needs only its time. Anything else says what state it is in. */
const metaOf = (node) => [toneOf(node.status) !== 'positive' && humanise(node.status), node.time].filter(Boolean).join(', ');

/** Lets LONG_JOB_NAMES wrap at the underscores. */
const breakable = (name) => String(name).split('_').map((part, i) => <Fragment key={i}>{i > 0 && <>_<wbr /></>}{part}</Fragment>);

function LineageMap({ graph, selected, upstream, downstream, matches, onSelect }) {
  const scroller = useRef(null);
  const [room, setRoom] = useState(800);

  // Fit the whole flow to the space first. It scrolls only when stops would get too close to read.
  useLayoutEffect(() => {
    const measure = () => setRoom(scroller.current?.clientWidth || 800);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(scroller.current);
    return () => observer.disconnect();
  }, []);

  const columns = useMemo(() => layoutColumns(graph), [graph]);
  const pitch = Math.min(MAP.maxPitch, Math.max(MAP.minPitch, Math.floor((room - MAP.pad * 2) / columns.length)));
  const { positions, width, height } = useMemo(() => {
    const tallest = Math.max(1, ...columns.map((column) => column.length));
    const places = new Map();
    columns.forEach((column, c) => column.forEach((id, r) => places.set(id, {
      x: MAP.pad + (c + 0.5) * pitch,
      y: MAP.pad + MAP.dot + (r + (tallest - column.length) / 2) * MAP.row,
    })));
    return { positions: places, width: MAP.pad * 2 + columns.length * pitch, height: MAP.pad * 2 + tallest * MAP.row };
  }, [columns, pitch]);

  // Bring the selected job into view inside the map only, never by scrolling the page.
  useEffect(() => {
    const place = positions.get(selected);
    const el = scroller.current;
    if (!place) return;
    if (place.x - pitch / 2 < el.scrollLeft || place.x + pitch / 2 > el.scrollLeft + el.clientWidth) el.scrollLeft = place.x - el.clientWidth / 2;
    if (place.y - MAP.dot < el.scrollTop || place.y + MAP.row > el.scrollTop + el.clientHeight) el.scrollTop = place.y - el.clientHeight / 2;
  }, [positions, pitch, selected]);

  const related = (id) => id === selected || upstream.has(id) || downstream.has(id);
  const edges = [...graph.parents].flatMap(([to, from]) => from.map((id) => [id, to]));
  const traceOf = ([from, to]) => {
    if (!selected) return undefined;
    if (upstream.has(from) && (to === selected || upstream.has(to))) return 'needs';
    return (from === selected || downstream.has(from)) && downstream.has(to) ? 'waits' : undefined;
  };

  return (
    <div className="cb-lineage__scroll" ref={scroller}>
      <div className="cb-lineage__map" style={{ width, height }} data-tracing={selected ? true : undefined}>
        <svg width={width} height={height} aria-hidden="true">
          {[...edges].sort((a, b) => Boolean(traceOf(a)) - Boolean(traceOf(b))).map((edge) => {
            const a = positions.get(edge[0]);
            const b = positions.get(edge[1]);
            const bend = a.x + pitch * 0.3;
            const land = a.x + pitch * 0.7;
            const mid = (bend + land) / 2;
            const d = a.y === b.y ? `M${a.x} ${a.y}H${b.x}` : `M${a.x} ${a.y}H${bend}C${mid} ${a.y} ${mid} ${b.y} ${land} ${b.y}H${b.x}`;
            return <path key={edge.join('>')} data-trace={traceOf(edge)} d={d} />;
          })}
        </svg>
        <ul>
          {[...positions].sort(([a], [b]) => graph.depth.get(a) - graph.depth.get(b)).map(([id, { x, y }]) => {
            const node = graph.byId.get(id);
            const meta = metaOf(node);
            return (
              <li key={id} style={{ left: x - pitch / 2, top: y - MAP.dot, width: pitch, height: MAP.row }}>
                <button
                  type="button"
                  className={cx('cb-lineage__stop', matches?.includes(id) && 'is-match', selected && !related(id) && 'is-dim')}
                  data-tone={toneOf(node.status)}
                  aria-pressed={id === selected}
                  title={node.label ? `${node.label} (${id})` : id}
                  onClick={() => onSelect(id)}
                >
                  <i className="cb-dot" />
                  <span className="cb-lineage__label">{breakable(node.label ?? id)}</span>
                  {meta && <span className="cb-lineage__meta">{meta}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

function LineageTree(props) {
  const { graph, selected, onSelect, matches } = props;
  const [expanded, setExpanded] = useState(() => new Set(graph.roots));
  const scroller = useRef(null);

  // Open the branch that leads to the selected job.
  useEffect(() => {
    if (!selected) return;
    const route = graph.routeTo(selected);
    setExpanded((current) => new Set([...current, ...route.slice(0, -1).map((_, i) => route.slice(0, i + 1).join('>'))]));
  }, [graph, selected]);

  useEffect(() => {
    const row = scroller.current.querySelector('[aria-pressed="true"]');
    if (!row) return;
    const box = scroller.current.getBoundingClientRect();
    const place = row.getBoundingClientRect();
    if (place.top < box.top || place.bottom > box.bottom) scroller.current.scrollTop += place.top - box.top - box.height / 2;
  }, [selected, expanded]);

  const toggle = (path) => setExpanded((current) => {
    const next = new Set(current);
    if (!next.delete(path)) next.add(path);
    return next;
  });

  const branch = (id, trail) => {
    const path = [...trail, id].join('>');
    const node = graph.byId.get(id);
    const children = graph.children.get(id).filter((child) => !trail.includes(child));
    const open = expanded.has(path);
    const others = graph.parents.get(id).filter((parent) => parent !== trail[trail.length - 1]);
    return (
      <li key={path}>
        <div className="cb-lineage__row" data-selected={id === selected || undefined}>
          {children.length ? (
            <button type="button" className="cb-lineage__toggle" aria-expanded={open} aria-label={`${open ? 'Hide' : 'Show'} what follows ${node.label ?? id}`} onClick={() => toggle(path)}>
              <Icon name="chevronDown" size={14} />
            </button>
          ) : <span className="cb-lineage__toggle" />}
          <button type="button" className={cx('cb-lineage__pick', matches?.includes(id) && 'is-match')} data-tone={toneOf(node.status)} aria-pressed={id === selected} onClick={() => onSelect(id)}>
            <i className="cb-dot" />
            <span className="cb-lineage__label">{node.label ?? id}</span>
            <span className="cb-lineage__meta">{metaOf(node)}</span>
            {trail.length > 0 && others.length > 0 && (
              <span className="cb-lineage__also">also needs {others.map((other) => graph.byId.get(other).label ?? other).join(', ')}</span>
            )}
            {!open && children.length > 0 && <span className="cb-lineage__count">{children.length} next</span>}
          </button>
        </div>
        {open && children.length > 0 && <ul>{children.map((child) => branch(child, [...trail, id]))}</ul>}
      </li>
    );
  };

  return <div className="cb-lineage__tree" ref={scroller}><ul>{graph.roots.map((id) => branch(id, []))}</ul></div>;
}
