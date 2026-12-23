import { Button } from './Button.jsx';
import { Mark } from './Mark.jsx';
import './Sidebar.css';

/**
 * Conversation list.
 * groups: [{ label, items: [{ id, title }] }]
 */
export function Sidebar({ name = 'Chatbot', groups = [], activeId, onSelect, onNew, footer }) {
  return (
    <div className="cb-sidebar">
      <div className="cb-sidebar__brand"><Mark size={28} /><span>{name}</span></div>
      <Button icon="plus" className="cb-sidebar__new" onClick={onNew}>New request</Button>
      <nav className="cb-sidebar__list" aria-label="Conversations">
        {groups.filter((group) => group.items.length).map((group) => (
          <section key={group.label}>
            <h2>{group.label}</h2>
            <ul>
              {group.items.map((item) => (
                <li key={item.id}>
                  <button type="button" aria-current={item.id === activeId ? 'page' : undefined} title={item.title} onClick={() => onSelect?.(item.id)}>
                    {item.title}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </nav>
      {footer && <div className="cb-sidebar__footer">{footer}</div>}
    </div>
  );
}
