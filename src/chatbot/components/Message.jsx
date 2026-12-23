import { ActivityRoute } from './ActivityRoute.jsx';
import { ApprovalCard } from './ApprovalCard.jsx';
import { Button } from './Button.jsx';
import { AnswerStream } from './AnswerStream.jsx';
import { DataTable } from './DataTable.jsx';
import { MessageActions } from './MessageActions.jsx';
import { Notice } from './Notice.jsx';
import { RecordCard } from './RecordCard.jsx';
import { SourceList } from './SourceList.jsx';
import { StatusTimeline } from './StatusTimeline.jsx';
import { Thinking } from './Thinking.jsx';
import { toPlainText } from '../lib/parseAnswer.js';
import './Message.css';

export function UserMessage({ text }) {
  return (
    <div className="cb-user-message" data-scroll-anchor>
      <span className="cb-sr-only">You said: </span>
      <p>{text}</p>
    </div>
  );
}

/** Maps a block's `type` to a component. Extend it with the `renderers` prop. */
const defaultRenderers = {
  text: ({ block, streaming, references, onAsk }) => <AnswerStream text={block.text} streaming={streaming} references={references} onAsk={onAsk} />,
  record: ({ block }) => <RecordCard {...block} />,
  table: ({ block, onSelectRow }) => <DataTable {...block} onRowSelect={onSelectRow} />,
  timeline: ({ block }) => <StatusTimeline {...block} />,
  notice: ({ block }) => <Notice tone={block.tone} title={block.title}>{block.text}</Notice>,
  approval: ({ block, onApproval }) => (
    <ApprovalCard {...block} onApprove={() => onApproval?.(block.id, 'approve')} onDecline={() => onApproval?.(block.id, 'decline')} />
  ),
};

/** One assistant turn: the route it took, then the answer. */
export function AssistantMessage({ message, renderers, onApproval, onSelectRow, onRetry, onFeedback, onAsk, references }) {
  const { status, thinking, steps = [], blocks = [], sources = [], error } = message;
  const working = status === 'working';
  const all = { ...defaultRenderers, ...renderers };
  const copyText = blocks.filter((block) => block.type === 'text').map((block) => toPlainText(block.text)).join('\n\n');

  return (
    <article className="cb-assistant-message" aria-label="Chatbot" aria-busy={working || undefined}>
      {working && !thinking && !steps.length && !blocks.length && <p className="cb-assistant-message__pending">Reading your request</p>}
      {thinking && <Thinking text={thinking.text} streaming={working && !thinking.seconds && !blocks.length} seconds={thinking.seconds} />}
      <ActivityRoute steps={steps} />
      {blocks.map((block, i) => {
        const Block = all[block.type];
        if (!Block) return null;
        return (
          <Block
            key={block.id ?? i}
            block={block}
            streaming={working && i === blocks.length - 1}
            onApproval={onApproval}
            onSelectRow={onSelectRow}
            onAsk={onAsk}
            references={references}
          />
        );
      })}
      {status === 'error' && (
        <Notice
          tone="negative"
          title={error?.title ?? 'The request did not finish'}
          action={onRetry && <Button size="sm" icon="retry" onClick={onRetry}>Try again</Button>}
        >
          {error?.message}
        </Notice>
      )}
      {status === 'stopped' && (
        <Notice title="You stopped this request" action={onRetry && <Button size="sm" icon="retry" onClick={onRetry}>Run again</Button>} />
      )}
      {status === 'done' && (
        <>
          <SourceList sources={sources} />
          <MessageActions copyText={copyText} vote={message.vote} onFeedback={onFeedback} />
        </>
      )}
    </article>
  );
}
