import { useEffect, useState } from 'react';
import { IconButton } from '../chatbot/index.js';
import { AnswersDemo } from './AnswersDemo.jsx';
import { DockedDemo } from './DockedDemo.jsx';
import { Gallery } from './Gallery.jsx';
import { WorkspaceDemo } from './WorkspaceDemo.jsx';
import './demo.css';

const VIEWS = {
  answers: { label: 'Answers', View: AnswersDemo },
  workspace: { label: 'Workspace', View: WorkspaceDemo },
  docked: { label: 'Docked', View: DockedDemo },
  components: { label: 'Components', View: Gallery },
};

const viewFromHash = () => {
  const key = window.location.hash.slice(1).split('/')[0];
  return VIEWS[key] ? key : 'answers';
};

export function App() {
  const [view, setView] = useState(viewFromHash);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const onHash = () => setView(viewFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.cbTheme = dark ? 'dark' : 'light';
  }, [dark]);

  const { View } = VIEWS[view];
  return (
    <div className="demo">
      <div className="cb-root demo-bar">
        <nav aria-label="Demo views">
          {Object.entries(VIEWS).map(([key, { label }]) => (
            <a key={key} href={`#${key}`} aria-current={key === view ? 'page' : undefined}>{label}</a>
          ))}
          <a href="/agents.html">Agent UI</a>
        </nav>
        <span className="demo-bar__note">Sample data</span>
        <IconButton icon={dark ? 'sun' : 'moon'} label={dark ? 'Use light theme' : 'Use dark theme'} onClick={() => setDark(!dark)} />
      </div>
      <div className="demo-view"><View /></div>
    </div>
  );
}
