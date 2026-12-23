import { Fragment } from 'react';
import { InlineRef } from './InlineRef.jsx';
import './RichText.css';

/**
 * Renders the Markdown that assistants usually emit: headings, paragraphs, lists,
 * **bold**, links and `code`. It builds React elements, so model output is never
 * injected as HTML.
 *
 * Backticks are shown by meaning, not as grey boxes:
 *   - a record or job becomes an InlineRef the first time, and plain text after that
 *   - other short names become medium-weight text
 *   - only real code (commands, paths, expressions) keeps the monospace style
 *
 * lead: sets the first paragraph larger, as the verdict
 * references: { [id]: { title, status, fields } } details for InlineRef cards
 * citations: [1] in the text becomes a marker linked to sources[0]
 */
export function RichText({ text = '', lead = false, streaming = false, references, sourceCount = 0, activeSource, onSourceHover, onSourceSelect, onAsk }) {
  // Local to this render, so "first mention" stays correct when text streams in.
  const context = { seen: new Set(), references, sourceCount, activeSource, onSourceHover, onSourceSelect, onAsk };
  return (
    <div className="cb-richtext" data-lead={lead || undefined} data-streaming={streaming || undefined}>
      {toBlocks(text).map((block, i) => {
        if (block.type === 'p') return <p key={i}>{inline(block.lines.join(' '), context)}</p>;
        if (block.type === 'h') return <h3 key={i}>{inline(block.lines[0], context)}</h3>;
        const List = block.type;
        return (
          <List key={i} start={block.start}>
            {block.lines.map((line, j) => <li key={j}>{inline(line, context)}</li>)}
          </List>
        );
      })}
    </div>
  );
}

function toBlocks(text) {
  const blocks = [];
  let current = null;
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    const heading = line.match(/^#{1,6}\s+(.*)$/);
    const bullet = line.match(/^[-*]\s+(.*)$/);
    const numbered = line.match(/^(\d+)[.)]\s+(.*)$/);
    if (!line) {
      // A blank line ends a paragraph. Lists carry on, so "loose" lists keep their numbering.
      if (current?.type === 'p') current = null;
    } else if (heading) {
      blocks.push({ type: 'h', lines: [heading[1]] });
      current = null;
    } else {
      const type = bullet ? 'ul' : numbered ? 'ol' : 'p';
      if (!current || current.type !== type) {
        current = { type, lines: [], start: numbered ? Number(numbered[1]) : undefined };
        blocks.push(current);
      }
      current.lines.push(bullet?.[1] ?? numbered?.[2] ?? line);
    }
  }
  return blocks;
}

const TOKENS = /(\*\*.+?\*\*|`[^`]+`|\[[^\]]+\]\([^)\s]+\)|[^\s`*[\]]*\s*\[\d+\](?!\()[.,;:)]?)/g;
const LOOKS_LIKE_CODE = /[(){}<>=;$\\/\s]/;
const LOOKS_LIKE_ID = /^(?=.*[A-Z])(?=.*(\d|_.*_))[A-Z0-9]+([-_][A-Z0-9]+)+$/;

function inline(text, context) {
  return text.split(TOKENS).map((part, i) => {
    if (/^\*\*.+\*\*$/.test(part)) return <strong key={i}>{inline(part.slice(2, -2), context)}</strong>;
    if (/^`[^`]+`$/.test(part)) return <Fragment key={i}>{name(part.slice(1, -1), context)}</Fragment>;

    const link = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (link) {
      return /^https?:\/\//i.test(link[2])
        ? <a key={i} href={link[2]} target="_blank" rel="noreferrer">{link[1]}</a>
        : <Fragment key={i}>{link[1]}</Fragment>;
    }

    const cite = part.match(/^([^\s[\]]*)\s*\[(\d+)\]([.,;:)]?)$/);
    if (cite && Number(cite[2]) >= 1 && Number(cite[2]) <= context.sourceCount) {
      const number = Number(cite[2]);
      // Kept with the word before and the punctuation after, so a number never starts a line.
      return (
        <span key={i} className="cb-cited">
          {cite[1]}
          <button
            type="button"
            className="cb-cite"
            aria-label={`Source ${number}`}
            data-active={context.activeSource === number || undefined}
            onPointerEnter={() => context.onSourceHover?.(number)}
            onPointerLeave={() => context.onSourceHover?.(null)}
            onFocus={() => context.onSourceHover?.(number)}
            onBlur={() => context.onSourceHover?.(null)}
            onClick={() => context.onSourceSelect?.(number)}
          >
            {number}
          </button>
          {cite[3]}
        </span>
      );
    }
    return <Fragment key={i}>{part}</Fragment>;
  });
}

function name(value, { seen, references, onAsk }) {
  const details = references?.[value];
  if (!details && LOOKS_LIKE_CODE.test(value)) return <code>{value}</code>;
  if (!details && !LOOKS_LIKE_ID.test(value)) return <span className="cb-term">{value}</span>;
  if (seen.has(value)) return value;
  seen.add(value);
  return <InlineRef id={value} details={details} onAsk={onAsk} />;
}
