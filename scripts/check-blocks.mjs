// Checks that every block taught in the skill file, and every demo answer, draws correctly
// at every point of a stream. Run with: npm run check
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
// React warns about layout effects on a server. This script never hydrates, so ignore that one.
const report = console.error;
console.error = (...args) => String(args[0]).includes('useLayoutEffect') || report(...args);
let failures = 0;
const fail = (message) => { failures += 1; console.error(`FAIL ${message}`); };

try {
  const { AnswerStream, parseAnswer } = await vite.ssrLoadModule('/src/chatbot/index.js');
  const { answers } = await vite.ssrLoadModule('/src/demo/answers.js');
  const draw = (text) => renderToString(createElement(AnswerStream, { text, streaming: false, onAsk: () => {} }));

  const skill = readFileSync('skills/response-components/SKILL.md', 'utf8');
  const examples = skill.match(/^```ui\n[\s\S]*?^```$/gm) ?? [];
  for (const example of examples) {
    const [block] = parseAnswer(example);
    try {
      if (block.type === 'unreadable' || !draw(example).includes('cb-') ) fail(`skill example: ${example.slice(0, 80)}`);
    } catch (error) { fail(`skill example ${block.type}: ${error.message}`); }
  }

  let prefixes = 0;
  for (const answer of answers) {
    for (let end = 0; end <= answer.text.length; end += 1) {
      prefixes += 1;
      const blocks = parseAnswer(answer.text.slice(0, end), { streaming: true });
      const leaked = blocks.some((block) => block.type === 'text' && /```|"type"|^\s*\|/m.test(block.text));
      if (leaked) { fail(`${answer.id}: raw syntax shown after ${end} characters`); break; }
    }
    try {
      draw(answer.text);
      if (parseAnswer(answer.text).some((block) => block.type === 'unreadable')) fail(`${answer.id}: a block could not be read`);
    } catch (error) { fail(`${answer.id}: ${error.message}`); }
  }
  // A block nobody can mend is left out, and one that was cut off is never guessed at.
  if (parseAnswer('```ui\n{"type": oops}\n```')[0].type !== 'unreadable') fail('unreadable block was accepted');
  if (parseAnswer('```ui\n{"type": "ranking", "items": [{"label": "A"')[0].type !== 'unreadable') fail('cut-off block was accepted');

  console.log(`${examples.length} skill examples, ${answers.length} answers, ${prefixes} partial streams, ${failures} failures`);
} finally {
  await vite.close();
}
process.exit(failures ? 1 : 0);
