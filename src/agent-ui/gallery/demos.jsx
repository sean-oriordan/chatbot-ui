import { useEffect, useRef, useState } from 'react';
import * as Ui from '../index.js';

/* Every demo passes invented data to a real component. Copy from here to see how each one is used. */

const SOURCES = [
  { name: 'Payments queue, 11:40', short: 'Payments queue', quote: '14 payments are on hold today.', where: 'Payments queue, holds view' },
  { name: 'Approver list', short: 'Approver list', quote: 'Tom Ellis covers for Priya Shah on 22 December.', where: 'Approver list, cover arrangements' },
];
const THINK = { steps: [{ text: 'Reading today’s payments', note: '312 payments, 14 on hold' }, { text: 'Finding what each one is waiting for', note: 'Three different reasons' }, { text: 'Checking who can clear them', note: 'One approver covers nine' }], reasoning: 'Fourteen holds could have fourteen causes, so I grouped them by what would release them. Nine share one approver, who is out today. The useful answer is who can approve instead.', searches: [{ query: 'payments on hold today', found: '14 results in the payments queue' }, { query: 'cover for Priya Shah', found: '1 result in the approver list' }] };
const TOOLS = [{ icon: 'search', label: 'Searched', target: 'payments on hold', detail: '14 payments found, worth $25.5m.' }, { icon: 'table', label: 'Compared', target: 'hold reasons', detail: 'Nine wait for approval, three have the wrong details, two are over a limit.' }, { icon: 'people', label: 'Looked up', target: 'approver cover', detail: 'Tom Ellis covers for Priya Shah until 4 January.' }];
const ANSWER = 'Fourteen payments are on hold, and nine of them need the same approver. [1] Priya Shah is out today, so Tom Ellis can approve them instead. [2] The first must go by 14:30.';
const FOLLOW = ['What happens if we miss 14:30?', 'Which clients are affected?'];
const LEVELS = [{ name: 'Quick', note: 'A few seconds' }, { name: 'Normal', note: 'Under a minute' }, { name: 'Deep', note: 'A few minutes' }];
const PARTS = [{ name: 'This conversation', value: 38 }, { name: 'Files', value: 21 }, { name: 'Instructions', value: 6 }, { name: 'Tools', value: 4 }];
const PROMPT = { models: ['Default', 'Faster', 'More thorough'], sources: [{ name: 'Payments queue', note: 'Holds and cut-off times', icon: 'table' }, { name: 'Policies', note: 'Current versions only', icon: 'doc' }, { name: 'Release calendar', note: 'This month and next', icon: 'clock' }, { name: 'People', note: 'Who does what, and when', icon: 'people' }], commands: [{ name: 'Summarise', note: 'Shorten a file or a thread', icon: 'doc', fill: 'Summarise ' }, { name: 'Compare', note: 'Put two things side by side', icon: 'chart', fill: 'Compare ' }, { name: 'Draft', note: 'Write a message for you', icon: 'edit', fill: 'Draft a message to ' }] };

const REPLIES = { 'What happens if we miss 14:30?': 'It goes out the next working day. Harbour Shipping’s contract charges interest on late payment, so approve that one first.', 'Which clients are affected?': 'Nine clients are waiting on approval. Harbour Shipping, Northfield Foods and Calder Energy make up most of the value. [1]' };

/** The parts working together. */
export function Together() {
  const [turns, setTurns] = useState([{ id: 0, q: 'Which payments are stuck, and why?', stage: 0 }]); const id = useRef(1);
  const patch = (key, stage) => setTurns((all) => all.map((t) => (t.id === key && t.stage >= 0 ? { ...t, stage: Math.max(t.stage, stage) } : t)));
  /* Follow the newest words, unless the reader has scrolled up. */
  const log = useRef(null);
  useEffect(() => {
    const el = log.current; let stay = true;
    const scrolled = () => { stay = el.scrollHeight - el.scrollTop - el.clientHeight < 60; };
    const grown = new ResizeObserver(() => { if (stay) el.scrollTop = el.scrollHeight; });
    el.addEventListener('scroll', scrolled); grown.observe(el.firstChild);
    return () => { el.removeEventListener('scroll', scrolled); grown.disconnect(); };
  }, []);
  const last = turns.at(-1); const busy = last.stage >= 0 && last.stage < 3;
  const ask = (q) => { if (busy) return; const key = id.current; id.current += 1; setTurns((all) => [...all, { id: key, q, stage: 0, short: true }]); };
  return (
    <div className="gl-chat">
      <div className="gl-log" ref={log}><div>
        {turns.map((t) => <div key={t.id} className="gl-turn"><p className="gl-me ag-rise">{t.q}</p>
          {t.stage === -1 ? <p>You stopped this one.</p> : <>
            <Ui.Thinking {...(t.short ? { steps: [{ text: 'Looking through the records' }, { text: 'Checking the answer' }] } : THINK)} onDone={() => patch(t.id, t.short ? 2 : 1)} />
            {t.stage >= 1 && !t.short && <div className="ag-rise"><Ui.ToolRun calls={TOOLS} speed={600} onDone={() => patch(t.id, 2)} /></div>}
            {t.stage >= 2 && <Ui.StreamingText text={t.short ? REPLIES[t.q] ?? 'This is a demo, so I only know the suggested questions.' : ANSWER} sources={SOURCES} followUps={FOLLOW.filter((f) => !turns.some((x) => x.q === f))} onAsk={ask} onDone={() => patch(t.id, 3)} />}</>}
        </div>)}
      </div></div>
      <Ui.PromptBar {...PROMPT} busy={busy} onSend={ask} onStop={() => setTurns((all) => all.map((t) => (t.id === last.id ? { ...t, stage: -1 } : t)))} meter={<Ui.ContextMeter max={200} parts={PARTS} />} />
    </div>
  );
}

function Loaders() { const [v, setV] = useState('Sweep'); return <div className="gl-mid"><Ui.Loading key={v} variant={v} label="Checking payments" /><Ui.Segmented label="Style" options={Ui.loaderStyles} value={v} onChange={setV} /></div>; }
function Marbles() { const [s, setS] = useState('Working'); return <div className="gl-mid"><div className="gl-marbles">{['Payments', 'Releases', 'Policies', 'Access', 'Reports'].map((n) => <span key={n}><Ui.Marble name={n} size={58} state={s.toLowerCase()} />{n}</span>)}</div><Ui.Segmented label="State" options={['Idle', 'Working', 'Waiting']} value={s} onChange={setS} /></div>; }
function Voice() { const [s, setS] = useState('Listening'); return <div className="gl-mid"><Ui.VoiceBars state={s.toLowerCase()} /><Ui.Segmented label="State" options={['Idle', 'Listening', 'Thinking', 'Talking']} value={s} onChange={setS} /></div>; }

const B = 'Beautiful UI'; const A = 'assistant-ui'; const E = 'AI Elements'; const L = 'ElevenLabs UI';
export const GROUPS = [
  { name: 'Working', items: [
    { id: 'loading', name: 'Loading', from: B, note: 'Four rhythms, a word for what’s happening, and the time.', el: <Loaders /> },
    { id: 'thinking', name: 'Thinking', from: B, note: 'Folds to one line when it finishes. Open it for the full trace.', el: <Ui.Thinking {...THINK} /> },
    { id: 'actions', name: 'Actions', from: B, note: 'What the agent did, one line each. Select a line for detail.', el: <Ui.ToolRun calls={TOOLS} files={[{ name: 'Hold report', added: 14, removed: 0 }, { name: 'Cover list', added: 2, removed: 1 }]} /> },
    { id: 'tasks', name: 'Task rows', from: B, note: 'Live progress. A failure opens itself and offers a retry.', el: <Ui.TaskRows tasks={[{ name: 'Check payment details', meta: '14 payments', ms: 1800, items: ['11 match', '3 have a different account number'] }, { name: 'Find approvers', meta: '1 person', ms: 1500, items: ['Tom Ellis covers for Priya Shah'] }, { name: 'Draft messages', meta: '2 drafts', ms: 1700, fails: 'The mail service didn’t answer.', items: ['To Tom Ellis', 'To Treasury'] }]} /> },
    { id: 'plan', name: 'Plan', from: B, note: 'Remove steps you don’t want, start it, and stop whenever you like.', el: <Ui.TaskPlan title="Clear today’s stuck payments" steps={[{ todo: 'List the payments on hold', doing: 'Listing the payments on hold', result: '14 found', ms: 1300 }, { todo: 'Group them by cause', doing: 'Grouping them by cause', result: '3 causes', ms: 1600 }, { todo: 'Find who can approve', doing: 'Finding who can approve', result: 'Tom Ellis', ms: 1400 }, { todo: 'Draft the request', doing: 'Drafting the request', result: 'Ready to send', ms: 1700 }]} /> },
    { id: 'helpers', name: 'Helpers at work', from: A, note: 'Several agents at once, each with its own progress.', el: <Ui.Subagents agents={[{ name: 'Payments', doing: 'Reading 312 payments', found: '14 are on hold', ms: 3200 }, { name: 'People', doing: 'Checking who is in today', found: 'Priya Shah is out', ms: 2100 }, { name: 'Contracts', doing: 'Looking for late fees', found: '1 contract charges interest', ms: 5200 }]} /> },
    { id: 'marbles', name: 'Agent marbles', from: `${B} and ${L}`, note: 'Colours come from the name, so every agent is recognisable.', el: <Marbles /> },
    { id: 'status', name: 'Status pill', from: A, note: 'One small answer to “what is it doing?”', el: <Ui.StatusPill states={[{ text: 'Reading payments', is: 'working' }, { text: 'Comparing totals', is: 'working' }, { text: 'Waiting for you', is: 'waiting' }, { text: 'Writing it up', is: 'working' }]} /> },
    { id: 'handoff', name: 'Handoff', from: A, note: 'Shows who has the work now, and what they were told.', el: <Ui.Handoff from={{ name: 'Triage', job: 'Found the cause' }} to={{ name: 'Payments', job: 'Fixing it now' }} brief="Nine payments need approval by 14:30. Priya Shah is out, so go to Tom Ellis. Start with Harbour Shipping." /> },
    { id: 'trace', name: 'Time breakdown', from: A, note: 'Where the time went. Point at a bar to see why.', el: <Ui.Trace spans={[{ name: 'Whole answer', start: 0, ms: 6400, kind: 'all', note: 'From your question to the last word.' }, { name: 'Understand', start: 0, ms: 700, kind: 'think', depth: 1, note: 'Working out what you were asking for.' }, { name: 'Read payments', start: 700, ms: 2900, kind: 'tool', depth: 1, note: 'The payments queue was slow. It usually takes one second.' }, { name: 'Read approvers', start: 900, ms: 800, kind: 'tool', depth: 1, note: 'Ran at the same time as reading payments.' }, { name: 'Compare', start: 3600, ms: 1100, kind: 'think', depth: 1, note: 'Grouping 14 payments by cause.' }, { name: 'Write', start: 4700, ms: 1700, kind: 'think', depth: 1, note: 'Writing the answer and adding sources.' }]} /> },
    { id: 'voice', name: 'Voice', from: L, note: 'Four states you can tell apart at a glance.', el: <Voice /> },
  ] },
  { name: 'Answering', items: [
    { id: 'answer', name: 'Streaming answer', from: `${A} and ${B}`, note: 'New words arrive blue and settle. Point at a source to check it.', el: <Ui.StreamingText text={ANSWER} sources={SOURCES} followUps={FOLLOW} /> },
    { id: 'recommendation', name: 'Recommendation', from: B, note: 'One suggestion, how sure it is, and other ways to go.', el: <Ui.Recommendation title="Move the nine approvals to Tom Ellis?" body="They cover for Priya Shah until 4 January and are in today until 17:30." confidence={3} why="The cover arrangement is recorded" others={[{ title: 'Ask Marcus Lind instead', note: 'Can approve only the ones over $1m' }, { title: 'Wait for Priya Shah', note: 'Seven would miss today’s cut-off' }]} /> },
    { id: 'passages', name: 'What it read', from: B, note: 'The exact passage behind an answer, highlighted.', el: <Ui.ContextCards chunks={[{ title: 'Cover for approvers', score: 96, text: 'If an approver is away, the person named on the cover list may approve on their behalf up to the same limit.', match: 'may approve on their behalf up to the same limit', file: 'Payments policy, section 4' }, { title: 'Late payments', score: 81, text: 'Payments that miss the daily cut-off are sent on the next working day without a new approval.', match: 'sent on the next working day', file: 'Payments policy, section 7' }]} /> },
    { id: 'changes', name: 'Proposed changes', from: B, note: 'Untick what you don’t want, apply the rest, undo if needed.', el: <Ui.DiffTable title="Tidy the approver list" columns={['Person', 'Limit', 'Cover']} rows={[{ id: 1, change: 'remove', cells: ['Jo Barrett', '$5m', 'None'] }, { id: 2, cells: ['Priya Shah', '$5m', 'Tom Ellis'] }, { id: 3, change: 'edit', cells: ['Tom Ellis', '$5m', 'Priya Shah'], was: { 1: '$1m' } }, { id: 4, change: 'add', cells: ['Ana Costa', '$1m', 'Tom Ellis'] }]} /> },
    { id: 'insights', name: 'Insights', from: B, note: 'Short findings with a chart you can move along.', el: <Ui.Insights items={[{ text: 'Holds have doubled this week, almost all of them waiting for approval.', unit: '', labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Mon', 'Tue'], series: [{ name: 'On hold', points: [5, 6, 5, 7, 7, 10, 14] }, { name: 'Released', points: [5, 5, 6, 6, 7, 6, 4] }], ask: 'Why did it start on Monday?' }, { text: 'Approvals are slowest after 15:00, when only one person is in.', unit: ' min', labels: ['09:00', '11:00', '13:00', '15:00', '17:00'], series: [{ name: 'This week', points: [12, 14, 22, 48, 61] }, { name: 'Last week', points: [11, 12, 15, 19, 24] }], ask: 'Who could help after 15:00?' }]} /> },
    { id: 'rewrite', name: 'Edit in place', from: B, note: 'Choose a sentence and say what should change.', el: <Ui.SelectionEdit sentences={[{ text: 'Nine payments need approval today.', edits: { Shorter: 'Nine payments need approval.', Plainer: 'Nine payments are waiting for a yes.' } }, { text: 'In the absence of the primary approver, authority has been delegated in accordance with the cover list.', edits: { Shorter: 'Tom Ellis is covering.', Plainer: 'The usual approver is away, so Tom Ellis can approve instead.' } }, { text: 'Please start with Harbour Shipping.', edits: { Shorter: 'Start with Harbour Shipping.', Plainer: 'Please do Harbour Shipping first.' } }]} /> },
  ] },
  { name: 'Asking', items: [
    { id: 'prompt', name: 'Prompt bar', from: B, note: 'Type @ for a source or / for a command. Try the microphone.', el: <div className="gl-low"><Ui.PromptBar {...PROMPT} /></div> },
    { id: 'questions', name: 'Questions first', from: `${B} and ${A}`, note: 'One question at a time, then a summary you can change.', el: <Ui.QuestionFlow questions={[{ ask: 'Who is the report for?', options: ['My team', 'Senior management', 'The client'] }, { ask: 'What should it cover?', many: true, options: ['Payments on hold', 'Causes', 'Next steps'] }, { ask: 'How long should it be?', options: ['One paragraph', 'One page'] }]} /> },
    { id: 'asks', name: 'Requests in line', from: B, note: 'The agent asks for one thing. The rest wait behind it.', el: <Ui.AskStack asks={[{ title: 'Let me read the release calendar', why: 'Three people asked about release dates this week and I couldn’t answer.', seen: ['“Is Friday still on?”', '“When is the next free slot?”'], action: 'Allow' }, { title: 'Let me see who is on leave', why: 'I suggested an approver who was away twice this month.', seen: ['8 December: Priya Shah', '15 December: Marcus Lind'], action: 'Allow' }, { title: 'Let me save finished reports', why: 'You copied four reports into the team folder by hand.', seen: ['Weekly holds, four times'], action: 'Allow' }]} /> },
    { id: 'automation', name: 'Automation sentence', from: B, note: 'The sentence is the form. Select any part to change it.', el: <Ui.AutomationSentence parts={['When', { id: 'Trigger', tone: 'when', options: ['a payment is put on hold', 'a payment misses its cut-off', 'an approver is away'] }, 'for', { id: 'Amount', options: ['more than $1m', 'more than $5m', 'any amount'], after: ', ' }, { id: 'Action', tone: 'do', options: ['tell the approver', 'write a summary', 'find who is covering'] }, { id: 'Timing', options: ['straight away', 'every hour', 'at the end of the day'], after: '.' }]} /> },
    { id: 'queue', name: 'Waiting messages', from: E, note: 'Keep typing while it works. Reorder, send now or remove.', el: <Ui.MessageQueue items={['Also check last week’s holds', 'Which of these are over $1m?', 'Draft a note to Tom Ellis']} /> },
    { id: 'effort', name: 'Thinking effort', from: A, note: 'Trade speed for care, and see what it costs in time.', el: <Ui.EffortPicker levels={LEVELS} /> },
    { id: 'memory', name: 'Memory used', from: E, note: 'How full the conversation is, and with what.', el: <div className="gl-low"><Ui.ContextMeter startOpen max={200} parts={PARTS} /></div> },
  ] },
];
