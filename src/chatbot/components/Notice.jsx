import { Icon } from './Icon.jsx';
import { cx } from './cx.js';
import './Notice.css';

/** tone: 'info' | 'positive' | 'warning' | 'negative'. `action` takes a Button. */
export function Notice({ tone = 'info', title, children, action }) {
  return (
    <div className={cx('cb-notice', `cb-notice--${tone}`)} role={tone === 'negative' ? 'alert' : undefined}>
      <Icon name={tone === 'positive' ? 'check' : tone === 'info' ? 'document' : 'alert'} />
      <div className="cb-notice__body">
        {title && <p className="cb-notice__title">{title}</p>}
        {children && <div>{children}</div>}
      </div>
      {action}
    </div>
  );
}
