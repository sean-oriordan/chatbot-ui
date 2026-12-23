import { useEffect, useMemo, useState } from 'react';
import { useSmoothText } from '../hooks/useSmoothText.js';
import { parseAnswer } from '../lib/parseAnswer.js';
import { Comparison } from './Comparison.jsx';
import { DataTable } from './DataTable.jsx';
import { Definitions } from './Definitions.jsx';
import { Fact } from './Fact.jsx';
import { Lineage } from './Lineage.jsx';
import { Overview } from './Overview.jsx';
import { PromptList } from './PromptList.jsx';
import { Ranking } from './Ranking.jsx';
import { RecordCard } from './RecordCard.jsx';
import { RichText } from './RichText.jsx';
import { RunTimeline } from './RunTimeline.jsx';
import { Skeleton } from './Skeleton.jsx';
import { SourceList } from './SourceList.jsx';
import { StatusTimeline } from './StatusTimeline.jsx';
import { SafeBlock } from './SafeBlock.jsx';
import { humanise, toneOf } from '../lib/status.js';
import './AnswerStream.css';

/** Draws nothing. The app hears about it through onBlockError and can ask the model again. */
function Unreadable({ text, onError }) {
  useEffect(() => { onError?.({ text }); }, [text]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

/** Block type to component. Add your own with the `renderers` prop. */
const blockRenderers = {
  fact: Fact,
  record: ({ status, ...rest }) => <RecordCard {...rest} status={typeof status === 'string' ? { label: humanise(status), tone: toneOf(status) } : status} />,
  table: ({ clickable, onAsk, ...rest }) => (
    <DataTable {...rest} onRowSelect={clickable && onAsk ? (row) => onAsk(`Tell me about ${row[rest.columns[0].key]}`) : undefined} />
  ),
  timeline: StatusTimeline,
  lineage: Lineage,
  runs: RunTimeline,
  overview: Overview,
  comparison: Comparison,
  definitions: Definitions,
  ranking: Ranking,
  code: ({ text }) => <pre className="cb-answer__code" tabIndex={0}>{text}</pre>,
  pending: ({ shape }) => <Skeleton shape={shape ?? 'table'} label="Preparing this part of the answer" />,
  unreadable: Unreadable,
};

const QUIET = ['sources', 'followUps', 'references'];

/**
 * Drop-in replacement for a Markdown component. Pass the raw text received so far.
 *
 *   <AnswerStream text={rawText} streaming={isStreaming} onAsk={sendMessage} />
 *
 * references: details for InlineRef cards, keyed by id. The text can add more in a `references` block
 * onBlockError: ({ text }) called when a block cannot be drawn. Nothing is shown in its place
 * sources: used when the text has no `sources` block of its own
 */
export function AnswerStream({ text = '', streaming = false, references, sources: givenSources, renderers, onAsk, onBlockError }) {
  const [shown, revealing] = useSmoothText(text, streaming);
  const parsed = useMemo(() => parseAnswer(shown, { streaming: revealing }), [shown, revealing]);
  const [activeSource, setActiveSource] = useState(null);
  const [openSource, setOpenSource] = useState(null);

  // These never take a place in the body, wherever the model wrote them.
  const sources = parsed.find((block) => block.type === 'sources')?.items ?? givenSources ?? [];
  const followUps = parsed.find((block) => block.type === 'followUps')?.items ?? [];
  const known = { ...references, ...parsed.find((block) => block.type === 'references')?.items };
  const body = parsed.filter((block) => !QUIET.includes(block.type) && !(block.type === 'pending' && QUIET.includes(block.shape)));
  const all = { ...blockRenderers, ...renderers };

  // Citations can stream in before the list does, so accept any number until it arrives.
  const sourceCount = sources.length || (revealing ? 99 : 0);

  return (
    <div className="cb-answer">
      {body.map((block, i) => {
        const last = i === body.length - 1;
        if (block.type === 'text') {
          return (
            <RichText
              key={i}
              text={block.text}
              lead={i === 0}
              streaming={revealing && last}
              references={known}
              sourceCount={sourceCount}
              activeSource={activeSource ?? openSource}
              onSourceHover={setActiveSource}
              onSourceSelect={(number) => setOpenSource(openSource === number ? null : number)}
              onAsk={onAsk}
            />
          );
        }
        const { type, ...props } = block;
        const Block = all[type];
        // The key changes when a placeholder becomes the real thing, so the arrival animates once.
        return (
          <div key={`${i}-${type}`} className={type === 'pending' || !Block || type === 'unreadable' ? undefined : 'cb-answer__block'}>
            {Block && type !== 'unreadable'
              ? <SafeBlock onError={() => onBlockError?.({ text: JSON.stringify(block) })}><Block {...props} onAsk={onAsk} /></SafeBlock>
              : <all.unreadable text={block.text ?? JSON.stringify(block)} onError={onBlockError} />}
          </div>
        );
      })}
      {!revealing && <SourceList sources={sources} active={activeSource} onHover={setActiveSource} openSource={openSource} onOpenChange={setOpenSource} />}
      {!revealing && onAsk && followUps.length > 0 && (
        <PromptList prompts={followUps.map((item, id) => (typeof item === 'string' ? { id, text: item } : { id, ...item }))} onSelect={onAsk} label="Suggested follow-ups" />
      )}
    </div>
  );
}
