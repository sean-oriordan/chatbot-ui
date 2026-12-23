import { useEffect, useRef } from 'react';
import { IconButton } from './Button.jsx';
import { Mark } from './Mark.jsx';
import './AssistantDock.css';

/**
 * Sits on top of an existing application: a launcher that opens a side panel.
 * The page behind stays usable, so people can read a record while they ask about it.
 */
export function AssistantDock({ open, onOpenChange, title = 'Chatbot', actions, children }) {
  const launcher = useRef(null);
  const panel = useRef(null);
  const wasOpen = useRef(open);

  useEffect(() => {
    if (open && !wasOpen.current) panel.current?.querySelector('textarea')?.focus();
    if (!open && wasOpen.current) launcher.current?.focus();
    wasOpen.current = open;
  }, [open]);

  return (
    <div className="cb-root cb-dock">
      {open ? (
        <aside
          ref={panel}
          className="cb-dock__panel"
          aria-label={title}
          onKeyDown={(event) => event.key === 'Escape' && onOpenChange(false)}
        >
          <header className="cb-dock__header">
            <Mark size={24} />
            <h2>{title}</h2>
            {actions}
            <IconButton icon="close" label="Close Chatbot" onClick={() => onOpenChange(false)} />
          </header>
          <div className="cb-dock__content">{children}</div>
        </aside>
      ) : (
        <button ref={launcher} type="button" className="cb-dock__launcher" onClick={() => onOpenChange(true)}>
          <Mark size={28} />Ask {title}
        </button>
      )}
    </div>
  );
}
