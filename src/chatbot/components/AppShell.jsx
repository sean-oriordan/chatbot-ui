import { useEffect, useRef } from 'react';
import { IconButton } from './Button.jsx';
import './AppShell.css';

/** Full-page layout: sidebar, header and content. The sidebar becomes a drawer on small screens. */
export function AppShell({ sidebar, title, actions, children, sidebarOpen = false, onSidebarOpenChange }) {
  const drawer = useRef(null);

  useEffect(() => {
    if (!sidebarOpen) return undefined;
    const opener = document.activeElement;
    drawer.current?.querySelector('button')?.focus();
    const onKeyDown = (event) => event.key === 'Escape' && onSidebarOpenChange?.(false);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      opener?.focus?.();
    };
    // Re-run only when the drawer opens or closes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sidebarOpen]);

  return (
    <div className="cb-root cb-shell" data-sidebar-open={sidebarOpen || undefined}>
      <aside className="cb-shell__sidebar" ref={drawer}>{sidebar}</aside>
      <div className="cb-shell__scrim" onClick={() => onSidebarOpenChange?.(false)} />
      <div className="cb-shell__main">
        <header className="cb-shell__header">
          <IconButton icon="menu" label="Open conversations" className="cb-shell__menu" onClick={() => onSidebarOpenChange?.(true)} />
          <h1>{title}</h1>
          <div className="cb-shell__actions">{actions}</div>
        </header>
        <main className="cb-shell__content">{children}</main>
      </div>
    </div>
  );
}
