import { useState } from 'react';
import {
  ActivityRoute, ApprovalCard, Comparison, Definitions, Fact, Lineage, Overview, Ranking, RunTimeline, Thinking, Button, Composer, DataTable, Icon, IconButton, iconNames, MessageActions, Notice,
  PromptList, RecordCard, RichText, Skeleton, SourceList, StatusPill, StatusTimeline, UserMessage,
} from '../chatbot/index.js';
import { parseAnswer } from '../chatbot/index.js';
import { answers, bigFlow } from './answers.js';
import { approvalBlock, failedTable, finishedRoute, payments, recordBlock, starterPrompts, timelineBlock } from './sampleData.js';

const runningRoute = [
  finishedRoute[0],
  { ...finishedRoute[1], status: 'running', label: 'Finding the payment', detail: undefined, durationMs: undefined },
  { id: 'c', label: 'Read the review notes', system: 'Name checking', status: 'waiting' },
];
const failedRoute = [finishedRoute[0], { ...finishedRoute[1], label: 'Find the payment', status: 'failed', detail: 'No response after 5 s', durationMs: 5000 }];

/** Pulls the props of one block out of a demo answer. */
const sample = (id, type = id) => {
  const { type: _, ...props } = parseAnswer(answers.find((answer) => answer.id === id).text).find((block) => block.type === type);
  return props;
};

const large = bigFlow();

const entries = [
  { name: 'Lineage', note: 'Jobs that depend on other jobs. Select one to trace what it needs and what waits on it.', States: () => (
    <>
      <Lineage {...sample('lineage')} onAsk={() => {}} />
      <State label="Tree, nothing selected"><Lineage {...sample('lineage')} focus={undefined} view="tree" /></State>
      <State label="1,000 jobs, drawn around the one that failed"><Lineage title="Overnight batch" nodes={large} focus="BOOK_0100" onAsk={() => {}} /></State>
    </>
  ) },
  { name: 'RunTimeline', note: 'When each run started and finished, against a deadline.', States: () => <RunTimeline {...sample('runs')} /> },
  { name: 'Overview', note: 'The state of many things at once, problems first. Select a status to see names.', States: () => <Overview {...sample('overview')} /> },
  { name: 'Comparison', note: 'Differences lead. Matching rows fold away.', States: () => <Comparison {...sample('comparison')} /> },
  { name: 'Definitions', note: 'How something is set up. Plain words first, technical names second, fields on request.', States: () => <Definitions {...sample('definitions')} /> },
  { name: 'Ranking', note: 'Which are biggest, on one scale.', States: () => <Ranking {...sample('ranking')} /> },
  { name: 'Fact', note: 'An answer that is one value.', States: () => <Fact {...sample('fact')} /> },
  { name: 'Thinking', note: 'The latest thought while the model reasons, then one line.', States: () => (
    <>
      <State label="Streaming"><Thinking streaming text="VALUE_POSITIONS failed at 19:20. Its error names a missing EUR curve. BUILD" /></State>
      <State label="Finished"><Thinking seconds={4} text={answers[0].thinking} /></State>
    </>
  ) },
  { name: 'ActivityRoute', note: 'Shows which systems a request passed through. It opens while work runs, then folds to one line.', States: () => (
    <>
      <State label="Running"><ActivityRoute steps={runningRoute} /></State>
      <State label="Finished, folded"><ActivityRoute steps={finishedRoute} /></State>
      <State label="Failed"><ActivityRoute steps={failedRoute} /></State>
    </>
  ) },
  { name: 'ApprovalCard', note: 'Puts a person between the assistant and any change. Name the action on the button.', States: ApprovalStates },
  { name: 'RecordCard', note: 'Key facts about one payment, trade or client.', States: () => <RecordCard {...recordBlock(payments[0])} /> },
  { name: 'StatusTimeline', note: 'Where a record is in its lifecycle. It turns vertical in narrow spaces.', States: () => (
    <>
      <StatusTimeline {...timelineBlock} />
      <State label="Narrow"><div style={{ maxWidth: 340 }}><StatusTimeline {...timelineBlock} /></div></State>
    </>
  ) },
  { name: 'DataTable', note: 'Sortable results. Select a heading to sort.', States: () => (
    <>
      <DataTable {...failedTable} />
      <State label="Empty"><DataTable title="Failed payments today" columns={failedTable.columns} rows={[]} emptyText="No payments failed today." /></State>
    </>
  ) },
  { name: 'Composer', note: 'Grows with the text. Send becomes Stop while the assistant works.', States: () => (
    <>
      <Composer onSend={() => {}} context={{ label: 'PMT-204817', onRemove: () => {} }} />
      <State label="Working"><Composer busy /></State>
    </>
  ) },
  { name: 'UserMessage', note: 'What the person asked.', States: () => <UserMessage text="Why is payment PMT-204817 on hold?" /> },
  { name: 'RichText', note: 'Names read as text, not code chips. Hover the job name or the source number.', States: () => (
    <>
      <RichText
        text={'`VALUE_POSITIONS` failed because the EUR curve was missing [1]. Run VALUE_POSITIONS again once `BUILD_CURVES` is fixed.\n\nReal code keeps its style: `retry --job value`.'}
        references={sample('lineage', 'references').items}
        sourceCount={1}
        onAsk={() => {}}
      />
      <State label="Streaming"><RichText streaming text="The payment is waiting for" /></State>
    </>
  ) },
  { name: 'PromptList', note: 'Starting points and follow-ups.', States: () => <PromptList prompts={starterPrompts.slice(0, 3)} /> },
  { name: 'Notice', note: 'Problems and confirmations. Say what happened and what to do.', States: () => (
    <Stack>
      <Notice title="Results are from 14:32">Refresh to get the latest status.</Notice>
      <Notice tone="positive" title="Value date moved" />
      <Notice tone="warning" title="The USD cut-off is in 20 minutes" />
      <Notice tone="negative" title="The balance could not be read" action={<Button size="sm" icon="retry">Try again</Button>}>Account records did not respond. Nothing was changed.</Notice>
    </Stack>
  ) },
  { name: 'SourceList', note: 'Where an answer came from. Select one to read the exact fact used.', States: () => <SourceList sources={sample('lineage', 'sources').items} /> },
  { name: 'MessageActions', note: 'Copy, run again and feedback.', States: () => <MessageActions copyText="Example answer" onRetry={() => {}} onFeedback={() => {}} /> },
  { name: 'Button', note: 'One primary button per decision.', States: () => (
    <>
      <Row><Button variant="primary">Move value date</Button><Button icon="plus">New request</Button><Button variant="quiet">Decline</Button><IconButton icon="copy" label="Copy" /></Row>
      <State label="Small, busy and disabled"><Row><Button size="sm">Try again</Button><Button variant="primary" busy>Submitting</Button><Button disabled>Unavailable</Button></Row></State>
    </>
  ) },
  { name: 'StatusPill', note: 'A status word with a colour. Never colour alone.', States: () => (
    <Row><StatusPill>Draft</StatusPill><StatusPill tone="info">Queued</StatusPill><StatusPill tone="positive">Settled</StatusPill><StatusPill tone="warning">On hold</StatusPill><StatusPill tone="negative">Failed</StatusPill></Row>
  ) },
  { name: 'Skeleton', note: 'The outline of what is coming, so the page does not jump.', States: () => <Stack><Skeleton shape="lineage" /><Skeleton shape="runs" /><Skeleton shape="record" /></Stack> },
  { name: 'Icon', note: 'Inline SVG, so there is no icon package to install.', States: () => (
    <div className="gallery__icons">{iconNames.map((name) => <span key={name}><Icon name={name} size={20} />{name}</span>)}</div>
  ) },
];

export function Gallery() {
  const jump = (event, name) => {
    event.preventDefault(); // the hash belongs to the demo's view switcher
    document.getElementById(name)?.scrollIntoView({ behavior: 'smooth' });
  };
  return (
    <div className="cb-root gallery">
      <nav aria-label="Components">
        {entries.map(({ name }) => <a key={name} href={`#components/${name}`} onClick={(event) => jump(event, name)}>{name}</a>)}
      </nav>
      <main>
        {entries.map(({ name, note, States }) => (
          <section key={name} id={name}>
            <h2>{name}</h2>
            <p className="gallery__note">{note}</p>
            <States />
          </section>
        ))}
      </main>
    </div>
  );
}

function ApprovalStates() {
  const [status, setStatus] = useState('pending');
  return (
    <>
      <ApprovalCard {...approvalBlock} status={status} onApprove={() => setStatus('approved')} onDecline={() => setStatus('declined')}
        outcome={status === 'approved' ? 'The value date is now 24 Dec 2026.' : status === 'declined' ? 'The payment was left as it was.' : undefined} />
      {status !== 'pending' && <State><Button size="sm" onClick={() => setStatus('pending')}>Reset example</Button></State>}
      <State label="Failed"><ApprovalCard {...approvalBlock} description={undefined} impact={undefined} status="failed" outcome="The payment was changed by someone else. Check it, then try again." /></State>
    </>
  );
}

const State = ({ label, children }) => <div className="gallery__state">{label && <h3>{label}</h3>}{children}</div>;
const Row = ({ children }) => <div className="gallery__row">{children}</div>;
const Stack = ({ children }) => <div className="gallery__stack">{children}</div>;
