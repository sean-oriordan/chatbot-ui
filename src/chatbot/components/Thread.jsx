import { useEffect } from 'react';
import { useStickToBottom } from '../hooks/useStickToBottom.js';
import { Button } from './Button.jsx';
import { Composer } from './Composer.jsx';
import { AssistantMessage, UserMessage } from './Message.jsx';
import { PromptList } from './PromptList.jsx';
import './Thread.css';

/**
 * The conversation: messages, follow-ups and composer. Fills its parent's height.
 * Spread the result of useAssistant() into it: <Thread {...assistant} />
 */
export function Thread({
  messages, status, sendMessage, stop, retry, resolveApproval,
  welcome, context, renderers, composerRef, onSelectRow, onFeedback, disclaimer, references,
}) {
  const busy = status === 'working';
  const { ref, atBottom, scrollToBottom } = useStickToBottom(messages);
  const last = messages[messages.length - 1];
  const followUps = !busy && last?.role === 'assistant' ? last.followUps ?? [] : [];

  // Always follow the user's own new message, even if they had scrolled up.
  const userCount = messages.filter((message) => message.role === 'user').length;
  useEffect(() => { scrollToBottom(); }, [userCount, scrollToBottom]);

  return (
    <div className="cb-thread">
      <div className="cb-thread__scroll" ref={ref}>
        <div className="cb-thread__column">
          {messages.length === 0 ? welcome : messages.map((message) => (
            message.role === 'user' ? (
              <UserMessage key={message.id} text={message.text} />
            ) : (
              <AssistantMessage
                key={message.id}
                message={message}
                renderers={renderers}
                references={references}
                onAsk={busy ? undefined : sendMessage}
                onApproval={(blockId, decision) => resolveApproval?.(message.id, blockId, decision)}
                onSelectRow={onSelectRow && !busy ? onSelectRow : undefined}
                onRetry={message === last ? retry : undefined}
                onFeedback={onFeedback && ((vote) => onFeedback(message.id, vote))}
              />
            )
          ))}
          {followUps.length > 0 && (
            <div className="cb-thread__follow-ups">
              <PromptList prompts={followUps} onSelect={sendMessage} label="Suggested follow-ups" />
            </div>
          )}
        </div>
      </div>

      <div className="cb-thread__dock">
        {!atBottom && messages.length > 0 && (
          <Button size="sm" icon="arrowDown" className="cb-thread__jump" onClick={() => scrollToBottom('smooth')}>Latest</Button>
        )}
        <Composer ref={composerRef} onSend={sendMessage} onStop={stop} busy={busy} context={context} />
        {disclaimer && <p className="cb-thread__disclaimer">{disclaimer}</p>}
      </div>

      <p className="cb-sr-only" role="status">
        {busy ? 'Chatbot is working' : last?.status === 'done' ? 'Answer ready' : ''}
      </p>
    </div>
  );
}
