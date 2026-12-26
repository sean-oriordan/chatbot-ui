import { StrictMode, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import '../agent-ui.css';
import { GROUPS, Together } from './demos.jsx';
import './gallery.css';

const LINKS = { 'Beautiful UI': 'https://www.beautifului.dev/', 'assistant-ui': 'https://www.assistant-ui.com/elements', 'AI Elements': 'https://elements.ai-sdk.dev/', 'ElevenLabs UI': 'https://ui.elevenlabs.io/' };

/** Starts a demo when it scrolls into view, and runs it again on request. */
function Stage({ item }) {
  const [seen, setSeen] = useState(false); const [run, setRun] = useState(0); const box = useRef(null);
  useEffect(() => { const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); o.disconnect(); } }, { threshold: 0.2 }); o.observe(box.current); return () => o.disconnect(); }, []);
  return (
    <article id={item.id} ref={box}><header><h3>{item.name}</h3><button type="button" className="ag-text" onClick={() => setRun(run + 1)}>Replay</button></header>
      <div className="gl-stage">{seen && <div key={run}>{item.el}</div>}</div>
      <p>{item.note} <small>After {item.from.split(' and ').map((n, i) => <span key={n}>{i > 0 && ' and '}<a href={LINKS[n]} target="_blank" rel="noreferrer">{n}</a></span>)}</small></p></article>
  );
}

function Gallery() {
  const [dark, setDark] = useState(false); const [run, setRun] = useState(0); const count = GROUPS.reduce((n, g) => n + g.items.length, 0);
  return (
    <div className="ag gl" data-theme={dark ? 'dark' : undefined}>
      <nav aria-label="Components"><div><strong>Agent UI</strong><button type="button" role="switch" aria-checked={dark} onClick={() => setDark(!dark)}>{dark ? 'Light' : 'Dark'}</button></div>
        <a href="#together">All together</a>{GROUPS.map((g) => <section key={g.name}><h2>{g.name}</h2>{g.items.map((i) => <a key={i.id} href={`#${i.id}`}>{i.name}</a>)}</section>)}</nav>
      <main>
        <section id="together" className="gl-top"><div><h1>{count} parts for an AI agent.</h1><p>Rebuilt in plain React and CSS from the best component sites. This conversation is made only of parts on this page.</p><button type="button" className="ag-btn" onClick={() => setRun(run + 1)}>Play it again</button></div><Together key={run} /></section>
        {GROUPS.map((g) => <section key={g.name}><h2>{g.name}</h2><div className="gl-grid">{g.items.map((i) => <Stage key={i.id} item={i} />)}</div></section>)}
      </main>
    </div>
  );
}
createRoot(document.getElementById('root')).render(<StrictMode><Gallery /></StrictMode>);
