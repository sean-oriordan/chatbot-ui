import { useEffect, useState } from 'react';
import { Collapse, Icon, Ring, Segmented, Shimmer, State, useElapsed, useSequence } from './base.jsx';

/* What the agent is doing right now. */

const BEATS = { Sweep: [0, 1, 2, 1, 2, 3, 2, 3, 4], Orbit: [0, 1, 2, 7, null, 3, 6, 5, 4], Pulse: [2, 1, 2, 1, 0, 1, 2, 1, 2], Rain: [0, 3, 1, 2, 5, 3, 4, 7, 5] };
export const loaderStyles = Object.keys(BEATS);

/** A tiny grid of pixels that keeps time. */
export const PixelLoader = ({ variant = 'Sweep' }) => <span className="ag-pixels" aria-hidden="true">{BEATS[variant].map((b, i) => <i key={i} style={b === null ? { animation: 'none' } : { '--d': b }} />)}</span>;

/** The loader, a word for what is happening, and the time so far. */
export function Loading({ label = 'Working', variant, running = true }) {
  const s = useElapsed(running);
  return <span className="ag-loading" role="status"><PixelLoader variant={variant} /><Shimmer>{label}</Shimmer><time aria-hidden="true">{s.toFixed(1)}s</time></span>;
}

/**
 * One line while it thinks, one line when it has finished, and the whole trace if you want it.
 * steps: [{ text, note? }]   reasoning: string   searches: [{ query, found }]
 */
export function Thinking({ steps, reasoning, searches = [], speed = 900, onDone }) {
  const [at] = useSequence(steps.length, speed); const done = at >= steps.length;
  const seconds = useElapsed(!done); const [open, setOpen] = useState(true); const [touched, setTouched] = useState(false);
  const tabs = ['Steps', reasoning && 'Reasoning', searches.length && 'Searches'].filter(Boolean); const [tab, setTab] = useState('Steps');
  useEffect(() => { if (!done) return undefined; const t = setTimeout(() => { if (!touched) setOpen(false); onDone?.(); }, 700); return () => clearTimeout(t); }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section className="ag-think">
      <button type="button" className="ag-think__head" aria-expanded={open} onClick={() => { setOpen(!open); setTouched(true); }}>
        {done ? <Icon name="spark" /> : <PixelLoader />}
        <span key={done ? 'done' : at} className="ag-rise">{done ? `Thought for ${Math.max(1, Math.round(seconds))} seconds` : <Shimmer>{steps[at].text}</Shimmer>}</span><Icon name="chev" />
      </button>
      <Collapse open={open}>
        <div className="ag-think__body">
          {tab === 'Steps' && <ol>{steps.slice(0, at + 1).map((s, i) => <li key={s.text} className="ag-rise"><State is={i < at ? 'done' : 'working'} /><span>{s.text}{s.note && i < at && <small>{s.note}</small>}</span></li>)}</ol>}
          {tab === 'Reasoning' && <p className="ag-rise">{reasoning}</p>}
          {tab === 'Searches' && <ol>{searches.map((s) => <li key={s.query} className="ag-rise"><Icon name="search" /><span>{s.query}<small>{s.found}</small></span></li>)}</ol>}
          {done && tabs.length > 1 && <Segmented label="Trace" options={tabs} value={tab} onChange={setTab} />}
        </div>
      </Collapse>
    </section>
  );
}

/** calls: [{ icon, label, target, detail }]   files: [{ name, added, removed }] */
export function ToolRun({ calls, files = [], speed = 800, onDone }) {
  const [at] = useSequence(calls.length, speed); const done = at >= calls.length;
  const [open, setOpen] = useState(true); const [shown, setShown] = useState(null);
  useEffect(() => { if (done) onDone?.(); }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section className="ag-tools">
      <button type="button" className="ag-tools__sum" aria-expanded={open} onClick={() => setOpen(!open)}><Icon name="chev" size={14} />{done ? `${calls.length} actions` : <Shimmer>{`Action ${at + 1} of ${calls.length}`}</Shimmer>}</button>
      <Collapse open={open}><ol>{calls.slice(0, at + 1).map((c, i) => (
        <li key={c.label + c.target} className="ag-rise">
          <button type="button" aria-expanded={shown === i} disabled={i >= at} onClick={() => setShown(shown === i ? null : i)}><Icon name={c.icon} /><b>{c.label}</b><span>{c.target}</span>{i >= at ? <Ring size={14} /> : <Icon name="chev" size={13} />}</button>
          <Collapse open={shown === i}><p>{c.detail}</p></Collapse>
        </li>))}</ol></Collapse>
      {done && files.length > 0 && <ul>{files.map((f, i) => <li key={f.name} className="ag-rise" style={{ animationDelay: `${i * 70}ms` }}>{f.name}<em>+{f.added}</em>{f.removed > 0 && <del>−{f.removed}</del>}</li>)}</ul>}
    </section>
  );
}

/** tasks: [{ name, meta, ms, fails?, items: [text] }]. They run one after another. */
export function TaskRows({ tasks }) {
  const [at, setAt] = useSequence(tasks.length, (i) => tasks[i].ms); const [open, setOpen] = useState(null); const [fixed, setFixed] = useState([]);
  const [pct, setPct] = useState(0);
  useEffect(() => { setPct(0); const t = setInterval(() => setPct((p) => Math.min(96, p + 100 / ((tasks[at]?.ms ?? 1000) / 100))), 100); return () => clearInterval(t); }, [at]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <ol className="ag-rows">{tasks.map((t, i) => {
      const is = i > at ? 'waiting' : i === at ? 'working' : t.fails && !fixed.includes(i) ? 'failed' : 'done';
      return (
        <li key={t.name} data-is={is}>
          <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>
            {is === 'working' ? <Ring value={pct} size={24}>{i + 1}</Ring> : <State is={is} />}<b>{t.name}</b><span>{t.meta}</span>{(is === 'done' || is === 'failed') && <em className="ag-rise">{is === 'done' ? 'Done' : 'Failed'}</em>}<Icon name="chev" size={14} />
          </button>
          <Collapse open={open === i || is === 'failed'}><ul>{is === 'failed' ? <li>{t.fails}<button type="button" className="ag-text" onClick={() => setFixed([...fixed, i])}>Try again</button></li> : t.items.map((x) => <li key={x}>{x}</li>)}</ul></Collapse>
        </li>);
    })}{at >= tasks.length && <li className="ag-rows__again"><button type="button" className="ag-text" onClick={() => { setFixed([]); setAt(0); }}>Run again</button></li>}</ol>
  );
}

/** Agree a plan, then watch the same card carry it out. steps: [{ todo, doing, result, ms }] */
export function TaskPlan(props) {
  const [run, setRun] = useState(0);
  return <PlanRun key={run} {...props} onAgain={() => setRun(run + 1)} />;
}
function PlanRun({ title, steps: given, onAgain }) {
  const [steps, setSteps] = useState(given); const [phase, setPhase] = useState('ready');
  const running = phase === 'running'; const [at] = useSequence(steps.length, (i) => steps[i].ms, running);
  const over = at >= steps.length && phase !== 'ready'; const time = useElapsed(running && !over);
  return (
    <section className="ag-card ag-plan">
      <header><b>{title}</b><span role="status">{over ? `Finished in ${time.toFixed(1)}s` : running ? `${at + 1} of ${steps.length}, ${time.toFixed(1)}s` : phase === 'stopped' ? 'Stopped' : `${steps.length} steps`}</span></header>
      <div className="ag-bar"><i style={{ width: `${(at / steps.length) * 100}%` }} /></div>
      <ol>{steps.map((s, i) => { const is = i < at ? 'done' : i === at && running ? 'working' : 'waiting'; return (
        <li key={s.todo} data-is={is}><State is={is} /><span key={is} className={is === 'waiting' ? undefined : 'ag-rise'}>{is === 'working' ? <Shimmer>{s.doing}</Shimmer> : s.todo}</span>{is === 'done' && <small className="ag-rise">{s.result}</small>}
          {phase === 'ready' && steps.length > 1 && <button type="button" aria-label={`Remove: ${s.todo}`} onClick={() => setSteps(steps.filter((x) => x !== s))}><Icon name="x" size={13} /></button>}</li>); })}</ol>
      <footer>{over ? <button type="button" className="ag-btn" onClick={onAgain}>Start over</button> : running ? <button type="button" className="ag-btn" onClick={() => setPhase('stopped')}><Icon name="stop" size={13} />Stop</button> : <button type="button" className="ag-btn ag-btn--main" onClick={() => setPhase('running')}>{phase === 'stopped' ? 'Carry on' : 'Start'}</button>}</footer>
    </section>
  );
}

/** agents: [{ name, doing, found, ms }]. They all work at once. */
export function Subagents({ agents }) {
  const [now, setNow] = useState(0); const all = Math.max(...agents.map((a) => a.ms));
  useEffect(() => { if (now >= all) return undefined; const t = setTimeout(() => setNow(now + 100), 100); return () => clearTimeout(t); }, [now, all]);
  const left = agents.filter((a) => now < a.ms).length;
  return (
    <section className="ag-subs"><header role="status">{left ? <Shimmer>{`${left} of ${agents.length} still working`}</Shimmer> : `All ${agents.length} have finished`}</header>
      <ul>{agents.map((a) => { const done = now >= a.ms; return <li key={a.name}><Marble name={a.name} size={28} state={done ? 'idle' : 'working'} /><b>{a.name}</b><span key={String(done)} className="ag-rise">{done ? a.found : a.doing}</span><div className="ag-bar" data-done={done || undefined}><i style={{ width: `${Math.min(100, (now / a.ms) * 100)}%` }} /></div></li>; })}</ul>
    </section>
  );
}

const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
/** A glass marble whose colours come from the agent's name, so each one is always recognisable. */
export function Marble({ name, size = 48, state = 'idle' }) {
  const h = hash(name); const hue = h % 360;
  return <span className="ag-marble" role="img" aria-label={`${name}, ${state}`} data-state={state} style={{ width: size, height: size, '--h1': hue, '--h2': (hue + 40 + (h % 50)) % 360, '--h3': (hue + 300) % 360, '--turn': `${h % 360}deg` }}><i /><i /><i /></span>;
}

/** One pill that always says what the agent is doing and for how long. */
export function StatusPill({ states, speed = 2200 }) {
  const [paused, setPaused] = useState(false); const [i, setI] = useState(0); const time = useElapsed(!paused);
  useEffect(() => { if (paused) return undefined; const t = setInterval(() => setI((n) => (n + 1) % states.length), speed); return () => clearInterval(t); }, [paused, states.length, speed]);
  const s = paused ? { text: 'Paused', is: 'paused' } : states[i];
  return <span className="ag-pill" data-is={s.is}><i /><span className="ag-pill__text" style={{ width: `${s.text.length + 1}ch` }}><span key={s.text} className="ag-rise">{s.text}</span></span><time>{Math.floor(time)}s</time><button type="button" aria-label={paused ? 'Resume' : 'Pause'} onClick={() => setPaused(!paused)}><Icon name={paused ? 'play' : 'pause'} size={13} /></button></span>;
}

/** from, to: { name, job }   brief: what the next agent needs to know */
export function Handoff({ from, to, brief }) {
  const [open, setOpen] = useState(false);
  return (
    <section className="ag-hand"><div><span><Marble name={from.name} size={44} /><b>{from.name}</b><small>{from.job}</small></span><i aria-hidden="true"><b /></i><span><Marble name={to.name} size={44} state="working" /><b>{to.name}</b><small>{to.job}</small></span></div>
      <button type="button" className="ag-text" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Hide what was passed on' : 'See what was passed on'}</button><Collapse open={open}><p>{brief}</p></Collapse></section>
  );
}

/** spans: [{ name, start, ms, kind, depth?, note }] in milliseconds */
export function Trace({ spans }) {
  const end = Math.max(...spans.map((s) => s.start + s.ms)); const slow = spans.filter((s) => s.depth).sort((a, b) => b.ms - a.ms)[0]; const [at, setAt] = useState(slow.name); const on = spans.find((s) => s.name === at);
  const secs = (ms) => `${(ms / 1000).toFixed(1)}s`;
  return (
    <section className="ag-trace"><header><b>{secs(end)} in total</b><span>{slow.name} took longest</span></header>
      <ol>{spans.map((s, i) => <li key={s.name}><button type="button" aria-pressed={at === s.name} onClick={() => setAt(s.name)} onPointerEnter={() => setAt(s.name)}><span style={{ paddingLeft: (s.depth ?? 0) * 14 }}>{s.name}</span><span><i data-kind={s.kind} style={{ left: `${(s.start / end) * 100}%`, width: `${(s.ms / end) * 100}%`, animationDelay: `${i * 90}ms` }} /></span><span>{secs(s.ms)}</span></button></li>)}</ol>
      <p key={at} className="ag-rise">{on.note}</p></section>
  );
}

/** state: 'idle' | 'listening' | 'thinking' | 'talking' */
export const VoiceBars = ({ state = 'idle', bars = 21 }) => <span className="ag-voice" data-state={state} role="img" aria-label={`Voice: ${state}`}>{Array.from({ length: bars }, (_, i) => <i key={i} style={{ '--i': i, '--h': 0.35 + 0.65 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.6 + 1)), '--far': Math.abs(i - (bars - 1) / 2) }} />)}</span>;
