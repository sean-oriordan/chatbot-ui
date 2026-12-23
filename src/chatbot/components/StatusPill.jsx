import { cx } from './cx.js';
import './StatusPill.css';

/** A status word with its mark. tone: 'neutral' | 'info' | 'positive' | 'warning' | 'negative' */
export function StatusPill({ tone = 'neutral', children }) {
  return <span className={cx('cb-pill', `cb-pill--${tone}`)} data-tone={tone}><i className="cb-dot" />{children}</span>;
}
