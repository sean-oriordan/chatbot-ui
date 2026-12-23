import { useEffect, useRef, useState } from 'react';
import { IconButton } from './Button.jsx';
import './MessageActions.css';

/**
 * Copy and feedback controls. A vote stays filled in until the person changes it.
 * onFeedback receives 'up', 'down' or null when cleared. Save it, and pass it back as `vote`.
 */
export function MessageActions({ copyText, vote: savedVote = null, onFeedback, onRetry }) {
  const [copyState, setCopyState] = useState('idle');
  const [vote, setVote] = useState(savedVote);
  const timer = useRef();

  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(copyText);
      setCopyState('copied');
    } catch {
      setCopyState('failed');
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopyState('idle'), 1800);
  };

  const choose = (value) => {
    const next = vote === value ? null : value;
    setVote(next);
    onFeedback?.(next);
  };

  return (
    <div className="cb-actions">
      {copyText && <IconButton icon={copyState === 'copied' ? 'check' : 'copy'} label="Copy answer" iconSize={16} onClick={copy} />}
      {onRetry && <IconButton icon="retry" label="Run again" iconSize={16} onClick={onRetry} />}
      {onFeedback && (
        <>
          <IconButton icon="thumbUp" label="Helpful" iconSize={16} pressed={vote === 'up'} onClick={() => choose('up')} />
          <IconButton icon="thumbDown" label="Not helpful" iconSize={16} pressed={vote === 'down'} onClick={() => choose('down')} />
        </>
      )}
      <span className="cb-actions__status" role="status">
        {copyState === 'copied' && 'Copied'}
        {copyState === 'failed' && 'Copy is blocked by the browser'}
      </span>
    </div>
  );
}
