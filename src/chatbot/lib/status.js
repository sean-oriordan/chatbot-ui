const TONES = [
  ['negative', /\b(fail(ed|ure)?|error|reject(ed)?|breach(ed)?|abort(ed)?|cancel(l?ed)?)\b/i],
  ['warning', /\b(late|delay(ed)?|hold|held|blocked|warning|at risk|overdue|stuck)\b/i],
  ['info', /\b(running|in progress|processing|active|started|queued)\b/i],
  ['neutral', /\b(not|waiting|pending|scheduled|idle|skipped|incomplete)\b/i],
  ['positive', /\b(complete(d)?|success(ful)?|succeeded|done|settled|passed|ok|approved|finished|on time)\b/i],
];

/** Picks a colour for a status word: 'negative' | 'warning' | 'info' | 'neutral' | 'positive'. */
export function toneOf(status) {
  const words = String(status ?? '').replace(/[_-]+/g, ' ');
  return TONES.find(([, pattern]) => pattern.test(words))?.[0] ?? 'neutral';
}

/** ON_HOLD becomes "On hold". Mixed-case text is left alone. */
export function humanise(status) {
  const text = String(status ?? '');
  if (!/^[A-Z0-9]+([_ ][A-Z0-9]+)*$/.test(text) || text.length < 3) return text;
  const words = text.replace(/_/g, ' ').toLowerCase();
  return words[0].toUpperCase() + words.slice(1);
}
