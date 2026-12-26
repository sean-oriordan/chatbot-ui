import { useEffect, useRef, useState } from 'react';
import { Collapse, Icon, Pick, Segmented, State, useDismiss } from './base.jsx';
import { VoiceBars } from './working.jsx';

/* Where the person tells the agent something, or the agent asks. */

/** questions: [{ ask, options, many? }]. One at a time, then a receipt that can be changed. */
export function QuestionFlow({ questions, onDone }) {
  const [i, setI] = useState(0); const [answers, setAnswers] = useState(questions.map(() => [])); const [own, setOwn] = useState(questions.map(() => '')); const [way, setWay] = useState(1);
  const go = (n) => { setWay(n > i ? 1 : -1); setI(n); if (n === questions.length) onDone?.(answers); };
  const said = (n) => [...answers[n], own[n].trim()].filter(Boolean);
  if (i === questions.length) return <section className="ag-card ag-flow ag-rise"><dl>{questions.map((q, n) => <div key={q.ask}><dt>{q.ask}</dt><dd>{said(n).join(', ') || 'Skipped'}<button type="button" className="ag-text" onClick={() => go(n)}>Change</button></dd></div>)}</dl></section>;
  const q = questions[i];
  const pick = (o) => { const has = answers[i].includes(o); setAnswers(answers.map((a, n) => (n !== i ? a : q.many ? (has ? a.filter((x) => x !== o) : [...a, o]) : has ? [] : [o]))); if (!q.many) setOwn(own.map((t, n) => (n === i ? '' : t))); };
  return (
    <section className="ag-card ag-flow"><div className="ag-bar"><i style={{ width: `${((i + 1) / questions.length) * 100}%` }} /></div>
      <div key={i} className="ag-flow__page" style={{ '--way': way }}><h3>{q.ask}</h3>
        <ul>{q.options.map((o, n) => <li key={o}><button type="button" aria-pressed={answers[i].includes(o)} onClick={() => pick(o)}><kbd>{n + 1}</kbd>{o}<Icon name="tick" /></button></li>)}<li><input value={own[i]} placeholder="Something else" aria-label="Something else" onChange={(e) => { setOwn(own.map((t, n) => (n === i ? e.target.value : t))); if (!q.many) setAnswers(answers.map((a, n) => (n === i ? [] : a))); }} /></li></ul></div>
      <footer><button type="button" className="ag-btn" disabled={i === 0} aria-label="Back" onClick={() => go(i - 1)}><Icon name="left" size={14} /></button><span>{i + 1} of {questions.length}</span><button type="button" className="ag-btn" onClick={() => { setAnswers(answers.map((a, n) => (n === i ? [] : a))); setOwn(own.map((t, n) => (n === i ? '' : t))); go(i + 1); }}>Skip</button><button type="button" className="ag-btn ag-btn--main" disabled={!said(i).length} onClick={() => go(i + 1)}>{i === questions.length - 1 ? 'Finish' : 'Continue'}</button></footer></section>
  );
}

/** asks: [{ title, why, seen: [text], action }]. One request in front, the rest wait behind it. */
export function AskStack({ asks }) {
  const [left, setLeft] = useState(asks); const [leaving, setLeaving] = useState(null); const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const answer = (yes) => { setLeaving(yes ? 'yes' : 'no'); timer.current = setTimeout(() => { setLeft((l) => l.slice(1)); setLeaving(null); }, 280); };
  if (!left.length) return <p className="ag-receipt ag-rise"><State is="done" /><span>Nothing else needs you</span><button type="button" className="ag-text" onClick={() => setLeft(asks)}>Show them again</button></p>;
  const a = left[0];
  return (
    <div className="ag-stack">{left.length > 2 && <i style={{ '--k': 2 }} />}{left.length > 1 && <i style={{ '--k': 1 }} />}
      <section className="ag-card" key={a.title} data-leaving={leaving ?? undefined}><h3>{a.title}</h3><p>{a.why}</p><ul>{a.seen.map((s) => <li key={s}>{s}</li>)}</ul><footer><span>{left.length > 1 ? `${left.length - 1} more waiting` : 'Last one'}</span><button type="button" className="ag-btn" onClick={() => answer(false)}>Not now</button><button type="button" className="ag-btn ag-btn--main" onClick={() => answer(true)}>{a.action}</button></footer></section></div>
  );
}

/** sources, commands: [{ name, note, icon }]. Type @ for a source or / for a command. */
export function PromptBar({ sources = [], commands = [], models = [], placeholder = 'Ask anything. Type @ for a source, / for a command', onSend, busy = false, onStop, meter }) {
  const [text, setText] = useState(''); const [tags, setTags] = useState([]); const [model, setModel] = useState(models[0]); const [at, setAt] = useState(0); const [voice, setVoice] = useState(false); const [shut, setShut] = useState(false); const [files, setFiles] = useState([]);
  const input = useRef(null); const box = useRef(null);
  const m = text.match(/(^|\s)([@/])(\w*)$/); const list = m && !shut ? (m[2] === '@' ? sources.filter((s) => !tags.includes(s.name)) : commands).filter((s) => s.name.toLowerCase().includes(m[3].toLowerCase())) : [];
  useDismiss(list.length > 0, () => setShut(true), box);
  useEffect(() => { const el = input.current; if (el) { el.style.height = 'auto'; el.style.height = `${Math.min(150, el.scrollHeight)}px`; } }, [text, voice]);
  const take = (s) => { const rest = text.slice(0, text.length - m[3].length - 1); if (m[2] === '@') { setTags([...tags, s.name]); setText(rest); } else setText(s.fill ?? `${rest}${s.name} `); setAt(0); input.current?.focus(); };
  const send = () => { if (!text.trim() || busy) return; onSend?.(text.trim(), { tags, model, files }); setText(''); setTags([]); setFiles([]); };
  const key = (e) => {
    if (list.length && ['ArrowDown', 'ArrowUp'].includes(e.key)) { e.preventDefault(); setAt((at + (e.key === 'ArrowDown' ? 1 : list.length - 1)) % list.length); } else if (list.length && ['Enter', 'Tab'].includes(e.key)) { e.preventDefault(); take(list[Math.min(at, list.length - 1)]); } else if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } else if (e.key === 'Backspace' && !text && tags.length) setTags(tags.slice(0, -1));
  };
  return (
    <div className="ag-prompt" ref={box}>
      {list.length > 0 && <ul className="ag-prompt__menu">{list.map((s, i) => <li key={s.name}><button type="button" data-on={i === Math.min(at, list.length - 1) || undefined} onPointerEnter={() => setAt(i)} onClick={() => take(s)}><Icon name={s.icon} /><b>{s.name}</b><span>{s.note}</span></button></li>)}</ul>}
      <div className="ag-prompt__box">{(tags.length > 0 || files.length > 0) && <div className="ag-prompt__tags">{tags.map((t) => <span key={t} className="ag-rise">{t}<button type="button" aria-label={`Remove ${t}`} onClick={() => setTags(tags.filter((x) => x !== t))}><Icon name="x" size={11} /></button></span>)}{files.map((f) => <span key={f.name} className="ag-rise">{f.name}<button type="button" aria-label={`Remove ${f.name}`} onClick={() => setFiles(files.filter((x) => x !== f))}><Icon name="x" size={11} /></button></span>)}</div>}
        {voice ? <div className="ag-prompt__voice"><VoiceBars state="listening" bars={33} /></div> : <textarea ref={input} rows={1} value={text} placeholder={placeholder} aria-label="Message" onChange={(e) => { setText(e.target.value); setShut(false); setAt(0); }} onKeyDown={key} />}
        <div className="ag-prompt__row"><label title="Add files"><Icon name="plus" /><span className="ag-sr">Add files</span><input type="file" multiple onChange={(e) => { setFiles([...files, ...e.target.files]); e.target.value = ''; }} /></label>{models.length > 0 && <Pick up label="Model" value={model} options={models} onChange={setModel} />}<span>{meter}</span><button type="button" aria-label={voice ? 'Stop dictation' : 'Dictate'} aria-pressed={voice} onClick={() => setVoice(!voice)}><Icon name="mic" /></button>{busy ? <button type="button" className="ag-prompt__go" aria-label="Stop" onClick={onStop}><Icon name="stop" /></button> : <button type="button" className="ag-prompt__go" aria-label="Send" disabled={!text.trim()} onClick={send}><Icon name="up" /></button>}</div></div>
    </div>
  );
}

/** parts: strings and { id, tone, options }. The sentence is the form. */
export function AutomationSentence({ parts, onChange }) {
  const [now, setNow] = useState(Object.fromEntries(parts.filter((p) => p.id).map((p) => [p.id, p.options[0]]))); const [on, setOn] = useState(false);
  const set = (id, v) => { const next = { ...now, [id]: v }; setNow(next); onChange?.(next, on); };
  return <section className="ag-card ag-auto" data-on={on || undefined}><p>{parts.map((p, i) => (typeof p === 'string' ? <span key={i}>{p} </span> : <span key={p.id} className="ag-rise" style={{ animationDelay: `${i * 90}ms` }}><Pick label={p.id} tone={p.tone} value={now[p.id]} options={p.options} onChange={(v) => set(p.id, v)} /></span>)).flatMap((el, i) => [el, parts[i].id ? <span key={`after-${i}`}>{parts[i].after ?? ' '}</span> : null])}</p><footer><span key={String(on)} className="ag-rise">{on ? 'On. It will run by itself.' : 'Off'}</span><button type="button" role="switch" aria-checked={on} aria-label="Run this automation" className="ag-switch" onClick={() => { setOn(!on); onChange?.(now, !on); }}><i /></button></footer></section>;
}

/** items: [text]. Messages sent while the agent is busy. */
export function MessageQueue({ items, onSendNow }) {
  const [list, setList] = useState(items); const [open, setOpen] = useState(true);
  const lift = (i) => setList((l) => { const n = [...l]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; return n; });
  if (!list.length) return <p className="ag-receipt ag-rise"><State is="done" /><span>Nothing waiting</span><button type="button" className="ag-text" onClick={() => setList(items)}>Fill it again</button></p>;
  return <section className="ag-card ag-queue"><button type="button" aria-expanded={open} onClick={() => setOpen(!open)}><Icon name="chev" size={14} />{list.length} waiting to send</button><Collapse open={open}><ol>{list.map((t, i) => <li key={t} className="ag-rise"><span>{t}</span>{i > 0 && <button type="button" aria-label={`Move up: ${t}`} title="Move up" onClick={() => lift(i)}><Icon name="up" size={14} /></button>}<button type="button" aria-label={`Send now: ${t}`} title="Send now" onClick={() => { onSendNow?.(t); setList(list.filter((x) => x !== t)); }}><Icon name="send" size={14} /></button><button type="button" aria-label={`Remove: ${t}`} title="Remove" onClick={() => setList(list.filter((x) => x !== t))}><Icon name="x" size={14} /></button></li>)}</ol></Collapse></section>;
}

/** levels: [{ name, note }] */
export function EffortPicker({ levels, value, onChange }) {
  const [own, setOwn] = useState(levels[1].name); const v = value ?? own; const i = levels.findIndex((l) => l.name === v);
  return <section className="ag-effort"><header><b>How hard to think</b><span key={v} className="ag-rise">{levels[i].note}</span></header><Segmented label="Effort" options={levels.map((l) => l.name)} value={v} onChange={(n) => { setOwn(n); onChange?.(n); }} /><div aria-hidden="true">{Array.from({ length: 28 }, (_, k) => <i key={k} data-on={k < ((i + 1) / levels.length) * 28 || undefined} style={{ transitionDelay: `${k * 9}ms` }} />)}</div></section>;
}

/** parts: [{ name, value }] adding up to what is used, in thousands of tokens */
export function ContextMeter({ parts, max, startOpen = false }) {
  const [open, setOpen] = useState(startOpen); const box = useRef(null); useDismiss(open, () => setOpen(false), box);
  const used = parts.reduce((t, p) => t + p.value, 0); const pct = Math.round((used / max) * 100);
  return <span className="ag-meter" ref={box}><button type="button" aria-expanded={open} aria-label={`Memory used: ${pct}%`} onClick={() => setOpen(!open)}><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><circle cx="10" cy="10" r="7.500" /><circle cx="10" cy="10" r="7.500" pathLength="100" strokeDasharray={`${pct} 100`} /></svg>{pct}%</button>
    {open && <span className="ag-meter__card ag-rise"><b>{used}k of {max}k tokens</b><span className="ag-meter__bar">{parts.map((p, i) => <i key={p.name} data-p={i} style={{ width: `${(p.value / max) * 100}%` }} />)}</span>{parts.map((p, i) => <span key={p.name}><i data-p={i} />{p.name}<b>{p.value}k</b></span>)}</span>}</span>;
}
