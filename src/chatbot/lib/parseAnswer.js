import { humanise, toneOf } from './status.js';

/**
 * Turns raw model text into blocks. Safe to call on every chunk of a stream.
 *
 * - Prose becomes { type: 'text', text }
 * - A ```ui fence holding JSON becomes that block, e.g. { type: 'lineage', … }
 * - A Markdown table becomes a table, or a record when it has one row
 * - Anything unfinished becomes { type: 'pending', shape } until it is complete
 */
export function parseAnswer(raw = '', { streaming = false } = {}) {
  const lines = raw.split('\n');
  const blocks = [];
  let prose = [];
  const flush = () => {
    if (prose.join('').trim()) blocks.push({ type: 'text', text: prose.join('\n').trim() });
    prose = [];
  };

  for (let i = 0; i < lines.length; i += 1) {
    const fence = lines[i].match(/^\s*```\s*([\w-]*)\s*$/);

    if (fence) {
      let end = i + 1;
      while (end < lines.length && !/^\s*```\s*$/.test(lines[end])) end += 1;
      const closed = end < lines.length;
      const body = lines.slice(i + 1, end).join('\n');
      flush();
      if (fence[1] !== 'ui') blocks.push({ type: 'code', language: fence[1], text: body });
      else if (closed || !streaming) blocks.push(readBlock(body, closed));
      else blocks.push({ type: 'pending', shape: body.match(/"type"\s*:\s*"(\w+)"/)?.[1] });
      i = end;
    } else if (isTableRow(lines[i]) && (isDivider(lines[i + 1]) || (streaming && i >= lines.length - 2))) {
      let end = i;
      while (end < lines.length && isTableRow(lines[end])) end += 1;
      const partial = streaming && end === lines.length; // the last row may be half written
      const open = partial || (streaming && end === lines.length - 1 && /^\s*\|?\s*$/.test(lines[end]));
      if (!open && !isDivider(lines[i + 1])) {
        prose.push(lines[i]); // Only looked like a table.
        continue;
      }
      const rows = lines.slice(i, partial ? end - 1 : end).map(splitRow);
      flush();
      // While a table streams, hold it back until two rows exist: one row alone could still be a record.
      if (open && rows.length < 4) blocks.push({ type: 'pending', shape: 'table' });
      else blocks.push(tableBlock(rows, open));
      i = end - 1;
    } else if (streaming && i === lines.length - 1 && /^\s*(`{1,3}\s*\w*|\|\s*)$/.test(lines[i])) {
      // The first characters of a fence or table. Wait, so they never flash as text.
    } else {
      prose.push(lines[i]);
    }
  }
  flush();
  return blocks;
}

/** The answer as plain text, for the Copy button. */
export function toPlainText(raw = '') {
  return raw
    .replace(/^\s*```ui\s*\n([\s\S]*?)^\s*```\s*$/gm, (_, body) => {
      const block = readBlock(body);
      return block.fallback ?? block.title ?? '';
    })
    .replace(/\s?\[\d+\](?!\()/g, '')
    .replace(/\*\*|`/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function readBlock(body, closed = true) {
  // Mend small slips only in a finished block. One that was cut off could be missing data.
  for (const text of closed ? [body, mend(body)] : [body]) {
    try {
      const block = JSON.parse(text);
      if (block && typeof block.type === 'string') return block;
    } catch {
      // Try the next version, then give up.
    }
  }
  return { type: 'unreadable', text: body };
}

/** Fixes the two slips models make most: trailing commas and missing closing brackets. */
function mend(body) {
  const open = [];
  let out = '';
  let quoted = false;
  for (let i = 0; i < body.length; i += 1) {
    const char = body[i];
    if (quoted) {
      out += char;
      if (char === '\\') { i += 1; out += body[i] ?? ''; } else if (char === '"') quoted = false;
      continue;
    }
    if (char === '"') quoted = true;
    if (char === '{' || char === '[') open.push(char === '{' ? '}' : ']');
    if (char === '}' || char === ']') {
      out = out.replace(/,\s*$/, '');
      while (open.length && open[open.length - 1] !== char) out += open.pop();
      open.pop();
    }
    out += char;
  }
  return out.replace(/,\s*$/, '') + open.reverse().join('');
}

const isTableRow = (line) => /^\s*\|.*\S/.test(line ?? '');
const isDivider = (line) => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-*:?\s*)*$/.test(line ?? '') && line.includes('|');
const splitRow = (line) => line.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((cell) => cell.replace(/\\\|/g, '|').trim());
const plain = (cell = '') => cell.replace(/\*\*|`/g, '');
const isNumeric = (cell) => /^[^\w-]{0,2}-?[\d,]+(\.\d+)?\s?(%|ms|s|sec|m|min|mins|h|hrs|k|bn)?$/i.test(cell);

function tableBlock([header, divider = [], ...body], streaming) {
  const labels = header.map(plain);
  const rows = body.filter((cells) => cells.some(Boolean));
  const statusColumn = labels.findIndex((label) => /^(status|state|result|outcome)$/i.test(label));

  if (rows.length === 1 && !streaming) {
    const cells = rows[0].map(plain);
    const fields = labels.map((label, i) => ({ label, value: cells[i] || 'Not available' }));
    return {
      type: 'record',
      title: cells[0],
      status: statusColumn > 0 && cells[statusColumn] ? { label: humanise(cells[statusColumn]), tone: toneOf(cells[statusColumn]) } : undefined,
      fields: fields.filter((_, i) => i !== 0 && i !== statusColumn),
    };
  }

  return {
    type: 'table',
    columns: labels.map((label, i) => ({
      key: `c${i}`,
      label,
      type: i === statusColumn ? 'status' : /-:$/.test(divider[i] ?? '') || (rows.length && rows.every((cells) => !cells[i] || isNumeric(plain(cells[i])))) ? 'numeric' : undefined,
    })),
    rows: rows.map((cells, r) => ({
      id: r,
      ...Object.fromEntries(labels.map((_, i) => {
        const value = plain(cells[i]);
        return [`c${i}`, i === statusColumn && value ? { label: humanise(value), tone: toneOf(value) } : value || null];
      })),
    })),
  };
}
