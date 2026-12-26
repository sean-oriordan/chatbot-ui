import { useEffect, useMemo, useRef, useState } from 'react';
import { Collapse, Icon, Shimmer, State, reduced, useSequence } from './base.jsx';

/* What the agent says, and what it is based on. */

function Cite({ n, source }) {
  const [open, setOpen] = useState(false);
  return <span className="ag-cite" onPointerEnter={() => setOpen(true)} onPointerLeave={() => setOpen(false)}><button type="button" aria-expanded={open} aria-label={`Source ${n}: ${source.name}`} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)}>{source.short ?? source.name}</button>{open && <span className="ag-cite__card"><b>{source.name}</b><span>{source.quote}</span><small>{source.where}</small></span>}</span>;
}

/**
 * New words land in the accent colour and settle into ink. `[1]` in the text becomes a source.
 * For a live stream, pass the text so far with live and set done when it ends.
 */
export function StreamingText({ text, sources = [], followUps = [], onAsk, speed = 45, live = false, done: ended = false, onDone }) {
  const words = useMemo(() => text.split(/\s+/).filter(Boolean), [text]);
  const [at] = useSequence(words.length, speed); const shown = live || reduced() ? words.length : at; const done = live ? ended : shown >= words.length;
  useEffect(() => { if (done) onDone?.(); }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  const cited = new Set([...text.matchAll(/\[(\d+)\]/g)].map((m) => m[1]).filter((n) => sources[n - 1])).size;
  const [copied, setCopied] = useState(false);
  return (
    <div className="ag-answer" aria-busy={!done}>
      <p>{words.slice(0, shown).map((w, i) => { const m = w.match(/^\[(\d+)\]([.,;]?)$/); return m && sources[m[1] - 1] ? <span key={i} className="ag-word"><Cite n={m[1]} source={sources[m[1] - 1]} />{m[2]} </span> : <span key={i} className="ag-word">{w} </span>; })}{!done && <i className="ag-caret" />}</p>
      {done && <div className="ag-answer__foot ag-rise">{cited > 0 && <span>{cited} {cited === 1 ? 'source' : 'sources'}</span>}<button type="button" onClick={() => navigator.clipboard?.writeText(text.replace(/ \[\d+\]/g, '')).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1400); }, () => {})}><Icon name={copied ? 'tick' : 'doc'} size={14} />{copied ? 'Copied' : 'Copy'}</button></div>}
      {done && followUps.length > 0 && <ul className="ag-follow">{followUps.map((f, i) => <li key={f} className="ag-rise" style={{ animationDelay: `${120 + i * 80}ms` }}><button type="button" onClick={() => onAsk?.(f)}>{f}<Icon name="arrow" size={14} /></button></li>)}</ul>}
    </div>
  );
}

/** title, children: the suggestion   confidence: 1 to 3   others: [{ title, note }] */
export function Recommendation({ title, body, confidence = 3, why, others = [], onAccept }) {
  const [open, setOpen] = useState(false); const [taken, setTaken] = useState(null);
  if (taken) return <section className="ag-card ag-rec ag-rise"><p className="ag-receipt"><State is="done" /><span>{taken}</span><button type="button" className="ag-text" onClick={() => setTaken(null)}>Undo</button></p></section>;
  const take = (t) => { setTaken(t); onAccept?.(t); };
  return (
    <section className="ag-card ag-rec"><h3>{title}</h3><p>{body}</p>
      <Collapse open={open}><ul>{others.map((o) => <li key={o.title}><button type="button" onClick={() => take(o.title)}><b>{o.title}</b><span>{o.note}</span></button></li>)}</ul></Collapse>
      <footer><span className="ag-sure" data-level={confidence} title={why}><i /><i /><i />{['', 'Low', 'Medium', 'High'][confidence]} confidence</span><button type="button" className="ag-btn" aria-expanded={open} onClick={() => setOpen(!open)}>Alternatives</button><button type="button" className="ag-btn ag-btn--main" onClick={() => take(title.replace(/\?$/, ''))}>Accept</button></footer></section>
  );
}

/** chunks: [{ title, text, match, file, score }]. `match` is the part of text that mattered. */
export function ContextCards({ chunks }) {
  const [open, setOpen] = useState(0);
  return <ul className="ag-chunks">{chunks.map((c, i) => { const [a, b] = c.text.split(c.match); return (
    <li key={c.title} className="ag-card ag-rise" style={{ animationDelay: `${i * 90}ms` }}><button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}><Icon name="doc" /><b>{c.title}</b><span>{c.score}% match</span><Icon name="chev" size={14} /></button><Collapse open={open === i}><p>{a}<mark>{c.match}</mark>{b}</p><small>{c.file}</small></Collapse></li>); })}</ul>;
}

/** rows: [{ id, change?: 'add' | 'remove' | 'edit', cells, was? }]   was: old values by column index */
export function DiffTable({ title, columns, rows }) {
  const changes = rows.filter((r) => r.change); const [on, setOn] = useState(changes.map((r) => r.id)); const [applied, setApplied] = useState(false);
  const left = applied ? rows.filter((r) => !(r.change === 'remove' && on.includes(r.id)) && !(r.change === 'add' && !on.includes(r.id))) : rows;
  return (
    <section className="ag-card ag-diff"><header><b>{title}</b><span>{applied ? 'Up to date' : 'Untick anything you don’t want'}</span></header>
      <div className="ag-scroll"><table><thead><tr>{columns.map((c) => <th key={c}>{c}</th>)}<th><span className="ag-sr">Include</span></th></tr></thead>
        <tbody>{left.map((r, i) => { const inc = on.includes(r.id); return <tr key={r.id} data-change={!applied && r.change ? r.change : undefined} data-off={(!applied && r.change && !inc) || undefined} style={{ '--i': i }}>{r.cells.map((c, k) => <td key={columns[k]}>{r.change === 'edit' && r.was?.[k] !== undefined ? (applied ? (inc ? c : r.was[k]) : <><del>{r.was[k]}</del> {c}</>) : c}</td>)}<td>{r.change && !applied && <input type="checkbox" checked={inc} aria-label={`Include ${r.cells[0]}`} onChange={() => setOn(inc ? on.filter((x) => x !== r.id) : [...on, r.id])} />}</td></tr>; })}</tbody></table></div>
      <footer><span>{applied ? `${on.length} changes applied` : `${changes.filter((r) => r.change === 'add').length} added, ${changes.filter((r) => r.change === 'edit').length} changed, ${changes.filter((r) => r.change === 'remove').length} removed`}</span>{applied ? <button type="button" className="ag-btn" onClick={() => setApplied(false)}><Icon name="undo" size={14} />Undo</button> : <button type="button" className="ag-btn ag-btn--main" disabled={!on.length} onClick={() => setApplied(true)}>Apply {on.length} {on.length === 1 ? 'change' : 'changes'}</button>}</footer></section>
  );
}

/** items: [{ text, unit, labels, series: [{ name, points }], ask }]. Move along the chart to read it. */
export function Insights({ items, onAsk }) {
  const [i, setI] = useState(0); const it = items[i]; const last = it.labels.length - 1; const [at, setAt] = useState(null); const k = at ?? last;
  const all = it.series.flatMap((s) => s.points); const lo = Math.min(...all); const hi = Math.max(...all); const y = (v) => 92 - ((v - lo) / (hi - lo || 1)) * 80; const x = (n) => (n / last) * 100;
  const go = (d) => { setI((i + d + items.length) % items.length); setAt(null); };
  const move = (e) => { const b = e.currentTarget.getBoundingClientRect(); setAt(Math.max(0, Math.min(last, Math.round(((e.clientX - b.left) / b.width) * last)))); };
  return (
    <section className="ag-card ag-insight"><header><b>Insights</b><span>{i + 1} of {items.length}</span><button type="button" aria-label="Previous" onClick={() => go(-1)}><Icon name="left" /></button><button type="button" aria-label="Next" onClick={() => go(1)}><Icon name="right" /></button></header>
      <div key={i} className="ag-rise"><p>{it.text}</p>
        <dl>{it.series.map((s, n) => <div key={s.name} data-s={n}><dt>{s.name}</dt><dd>{s.points[k]}{it.unit}</dd></div>)}<div><dt>Day</dt><dd>{it.labels[k]}</dd></div></dl>
        <div className="ag-plot" role="slider" tabIndex={0} aria-label="Day" aria-valuemin={0} aria-valuemax={last} aria-valuenow={k} aria-valuetext={`${it.labels[k]}: ${it.series.map((s) => `${s.name} ${s.points[k]}${it.unit}`).join(', ')}`} onPointerMove={move} onPointerLeave={() => setAt(null)} onKeyDown={(e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); setAt(Math.max(0, Math.min(last, k + d))); } }}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{it.series.map((s, n) => <polyline key={s.name} data-s={n} pathLength="1" points={s.points.map((v, j) => `${x(j)},${y(v)}`).join(' ')} />)}</svg>
          <i style={{ left: `${x(k)}%` }} />{it.series.map((s, n) => <b key={s.name} data-s={n} style={{ left: `${x(k)}%`, top: `${y(s.points[k])}%` }} />)}
        </div>
        <button type="button" className="ag-ask" onClick={() => onAsk?.(it.ask)}>{it.ask}<Icon name="arrow" size={14} /></button></div></section>
  );
}

/** sentences: [{ text, edits: { 'Shorter': '…', 'Plainer': '…' } }]. onEdit can return a promise of new text. */
export function SelectionEdit({ sentences, onEdit }) {
  const [now, setNow] = useState(sentences.map((s) => s.text)); const [on, setOn] = useState(1); const [busy, setBusy] = useState(null); const [past, setPast] = useState([]); const timer = useRef(null); const [own, setOwn] = useState('');
  useEffect(() => () => clearTimeout(timer.current), []);
  const edit = (kind) => { const i = on; setBusy(i); setOn(null); timer.current = setTimeout(async () => { const to = (await onEdit?.(now[i], kind)) ?? sentences[i].edits[kind] ?? now[i]; setPast((p) => [...p, now]); setNow((n) => n.map((t, k) => (k === i ? to : t))); setBusy(null); }, 1100); };
  return (
    <div className="ag-select"><p>{now.map((t, i) => <span key={i}><button type="button" aria-pressed={on === i} data-busy={busy === i || undefined} onClick={() => setOn(on === i ? null : i)}>{busy === i ? <Shimmer>{t}</Shimmer> : <span key={t} className={past.length ? 'ag-word' : undefined}>{t}</span>}</button> </span>)}</p>
      {on !== null && <form className="ag-float ag-rise" onSubmit={(e) => { e.preventDefault(); if (own.trim()) { edit(own.trim()); setOwn(''); } }}><input value={own} placeholder="Describe a change" aria-label="Describe a change" onChange={(e) => setOwn(e.target.value)} />{Object.keys(sentences[on].edits).map((k) => <button type="button" key={k} onClick={() => edit(k)}><Icon name={k === 'Shorter' ? 'edit' : 'spark'} size={14} />{k}</button>)}</form>}
      {on === null && past.length > 0 && busy === null && <button type="button" className="ag-text ag-rise" onClick={() => { setNow(past.at(-1)); setPast(past.slice(0, -1)); }}>Undo the change</button>}</div>
  );
}
