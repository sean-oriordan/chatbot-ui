import { useId, useState } from 'react';
import { cx } from './cx.js';
import { Icon } from './Icon.jsx';
import { RichText } from './RichText.jsx';
import './Thinking.css';

/**
 * The model's reasoning. While it streams, only the latest thought shows.
 * When it ends, it folds to "Thought for 6 s" and opens on request.
 */
export function Thinking({ text = '', streaming = false, seconds }) {
  const [open, setOpen] = useState(false);
  const bodyId = useId();
  if (!text && !streaming) return null;
  const thoughts = text.replace(/[*`#]/g, '').split(/(?<=[.!?])\s+|\n+/).map((item) => item.trim()).filter(Boolean);
  // The last sentence may be half written, so show the one before it once there is one.
  const latest = thoughts[Math.max(0, thoughts.length - 2)] ?? 'Thinking';

  return (
    <section className="cb-thinking" aria-label="Reasoning">
      <button type="button" aria-expanded={open} aria-controls={bodyId} onClick={() => setOpen(!open)}>
        <span key={streaming ? latest : 'done'} className={cx('cb-thinking__line', streaming && 'is-live')}>
          {streaming ? latest : seconds ? `Thought for ${seconds} s` : 'Thought it through'}
        </span>
        <Icon name="chevronDown" size={16} className={cx('cb-thinking__chevron', open && 'is-open')} />
      </button>
      <div id={bodyId} hidden={!open} className="cb-thinking__body"><RichText text={text} /></div>
    </section>
  );
}
