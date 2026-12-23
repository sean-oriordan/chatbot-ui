import { useState } from 'react';
import './Definitions.css';

/**
 * How something is set up: what each part does first, its technical name second,
 * and its fields on request. Replaces nested bullets full of code chips.
 *
 * groups: [{ name, note?, items: [{ what, name?, fields?: [{ label, name }] }] }]
 */
export function Definitions({ title = 'Definitions', groups = [], placeholder = 'Find a table or field' }) {
  const [query, setQuery] = useState('');
  const term = query.trim().toLowerCase();
  const matches = (item) => JSON.stringify(item).toLowerCase().includes(term);
  const shown = groups
    .map((group) => ({ ...group, items: (group.items ?? []).filter(matches) }))
    .filter((group) => group.items.length);

  return (
    <section className="cb-defs" aria-label={title}>
      <header>
        <h3>{title}</h3>
        <input type="search" value={query} placeholder={placeholder} aria-label={placeholder} onChange={(event) => setQuery(event.target.value)} />
      </header>

      {shown.map((group) => (
        <div key={group.name} className="cb-defs__group">
          <div className="cb-defs__name">
            <h4>{group.name}</h4>
            {group.note && <p>{group.note}</p>}
          </div>
          <div>
            {group.items.map((item) => {
              const row = <><span>{item.what}</span>{item.name && <code>{item.name}</code>}</>;
              if (!item.fields?.length) return <div key={item.what} className="cb-defs__row">{row}</div>;
              return (
                // Searching opens the rows it finds.
                <details key={`${item.what}${Boolean(term)}`} open={Boolean(term)}>
                  <summary className="cb-defs__row">{row}</summary>
                  <dl>
                    {item.fields.map((field) => (
                      <div key={field.name}><dt>{field.label}</dt><dd><code>{field.name}</code></dd></div>
                    ))}
                  </dl>
                </details>
              );
            })}
          </div>
        </div>
      ))}
      {!shown.length && <p className="cb-defs__none">Nothing matches “{query}”.</p>}
    </section>
  );
}
