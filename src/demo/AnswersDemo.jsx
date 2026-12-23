import { useEffect, useRef, useState } from 'react';
import { AssistantMessage, Button, UserMessage } from '../chatbot/index.js';
import { answerFor, answers } from './answers.js';

/** Replays raw model text in uneven chunks, the way an API stream arrives. */
export function AnswersDemo() {
  const [answer, setAnswer] = useState(answers[0]);
  const [run, setRun] = useState(0);
  const [showRaw, setShowRaw] = useState(false);
  const [message, setMessage] = useState({ status: 'working' });
  const stage = useRef(null);

  useEffect(() => {
    let timer;
    let thought = 0;
    let sent = 0;
    const { thinking = '', text } = answer;
    setMessage({ status: 'working' });
    stage.current.scrollTop = 0;

    const tick = () => {
      if (thought < thinking.length) {
        thought += 6 + Math.round(Math.random() * 10);
        const finished = thought >= thinking.length;
        setMessage({ status: 'working', thinking: { text: thinking.slice(0, thought), seconds: finished ? 4 : undefined } });
      } else {
        // Blocks are long, so move faster through them than through prose.
        const fenced = (text.slice(0, sent).match(/```/g) ?? []).length % 2 === 1;
        sent += (fenced ? 60 : 8) + Math.round(Math.random() * (fenced ? 90 : 22));
        const done = sent >= text.length;
        setMessage((current) => ({ ...current, status: done ? 'done' : 'working', blocks: [{ id: 'answer', type: 'text', text: text.slice(0, sent) }] }));
        if (done) return;
      }
      timer = setTimeout(tick, 40 + Math.random() * 70);
    };
    timer = setTimeout(tick, 400);
    return () => clearTimeout(timer);
  }, [answer, run]);

  const ask = (question) => {
    setAnswer(answerFor(question));
    setRun((count) => count + 1);
  };
  const raw = message.blocks?.[0]?.text ?? '';

  return (
    <div className="cb-root answers" data-raw={showRaw || undefined}>
      <nav aria-label="Example questions">
        {answers.map((item) => (
          <button key={item.id} type="button" aria-current={item.id === answer.id ? 'true' : undefined} onClick={() => ask(item.question)}>
            <span>{item.kind}</span>{item.question}
          </button>
        ))}
      </nav>
      <main ref={stage} className="cb-thread__scroll">
        <div className="answers__tools">
          <Button size="sm" icon="retry" onClick={() => setRun(run + 1)}>Play again</Button>
          <Button size="sm" variant="quiet" aria-pressed={showRaw} onClick={() => setShowRaw(!showRaw)}>{showRaw ? 'Hide raw stream' : 'Show raw stream'}</Button>
        </div>
        <div className="answers__thread">
          <UserMessage text={answer.question} />
          <AssistantMessage key={`${answer.id}-${run}`} message={message} onAsk={ask} onFeedback={() => {}} />
          {answer.note && message.status === 'done' && <p className="answers__note">{answer.note}</p>}
        </div>
      </main>
      {showRaw && <pre className="answers__raw" tabIndex={0} aria-label="Raw stream">{raw}</pre>}
    </div>
  );
}
