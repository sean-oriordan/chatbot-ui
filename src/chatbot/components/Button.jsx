import { forwardRef } from 'react';
import { cx } from './cx.js';
import { Icon } from './Icon.jsx';
import './Button.css';

/** variant: 'primary' | 'secondary' | 'quiet'. size: 'md' | 'sm'. */
export const Button = forwardRef(function Button(
  { variant = 'secondary', size = 'md', icon, busy = false, disabled, className, children, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type="button"
      className={cx('cb-button', `cb-button--${variant}`, `cb-button--${size}`, className)}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      {...rest}
    >
      {busy ? <span className="cb-button__spinner" aria-hidden="true" /> : icon && <Icon name={icon} size={16} />}
      {children}
    </button>
  );
});

/** Icon-only button. `label` is required: it is the accessible name and the tooltip. */
export const IconButton = forwardRef(function IconButton(
  { icon, label, pressed, className, iconSize = 18, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type="button"
      className={cx('cb-icon-button', className)}
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      {...rest}
    >
      <Icon name={icon} size={iconSize} />
    </button>
  );
});
