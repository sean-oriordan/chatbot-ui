import { useId, useState } from 'react';
import { cx } from './cx.js';
import { Icon } from './Icon.jsx';
import './SourceList.css';

/**
 * Where an answer came from. Numbers match the [1] markers in the text.
 *
 * sources: [{ label, system?, detail?, file?, readAt?, href? }]
 *   label says what the document is. The full file name goes in `file` and shows only when opened
 * active: number to light up, usually while its marker is hovered
 * openSource / onOpenChange: number whose detail is showing. Leave both out to let the list manage itself
 */
export function SourceList({ sources = [], active, onHover, openSource: controlled, onOpenChange }) {
  const baseId = useId();
  const [ownOpen, setOwnOpen] = useState(null);
  const openSource = controlled === undefined ? ownOpen : controlled;
  const setOpen = onOpenChange ?? setOwnOpen;
  if (!sources.length) return null;
  const opened = sources[openSource - 1];

  return (
    <section className="cb-sources" aria-label="Sources">
      <ol>
        {sources.map((source, i) => {
          const number = i + 1;
          const selected = openSource === number;
          return (
            <li key={source.id ?? number}>
              <button
                type="button"
                className={cx('cb-sources__item', active === number && 'is-active', selected && 'is-open')}
                aria-expanded={selected}
                aria-controls={selected ? `${baseId}-detail` : undefined}
                onPointerEnter={() => onHover?.(number)}
                onPointerLeave={() => onHover?.(null)}
                onClick={() => setOpen(selected ? null : number)}
              >
                <span className="cb-sources__number">{number}</span>
                <Icon name="document" size={15} />
                <span className="cb-sources__text">
                  <span className="cb-sources__label">{friendlyName(source.label)}</span>
                  {source.system && <span className="cb-sources__system">{source.system}</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      {opened && (
        <div id={`${baseId}-detail`} className="cb-sources__detail">
          <p>{opened.detail ?? `${friendlyName(opened.label)}${opened.system ? `, from ${opened.system}` : ''}`}</p>
          <p className="cb-sources__meta">
            {fileOf(opened) && <span className="cb-sources__file">{fileOf(opened)}</span>}
            {opened.readAt && <span>Read at {opened.readAt}</span>}
            {/^https?:\/\//i.test(opened.href ?? '') && (
              <a href={opened.href} target="_blank" rel="noreferrer">Open source<Icon name="arrowRight" size={14} /></a>
            )}
          </p>
        </div>
      )}
    </section>
  );
}

const FILE_NAME = /^\S+\.[a-z0-9]{2,5}$/i;
const fileOf = (source) => source.file ?? (FILE_NAME.test(source.label) ? source.label : null);

/** A safety net: "docs/batch_run-guide.pdf" reads as "Batch run guide". A real title is better. */
function friendlyName(label = '') {
  if (!FILE_NAME.test(label)) return label;
  const words = label.split('/').pop().replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
  return words[0].toUpperCase() + words.slice(1);
}
