import { ResultCard } from './ResultCard.jsx';
import './StatusTimeline.css';

const STATE_TEXT = { complete: 'Complete', current: 'Current stage', blocked: 'Blocked', upcoming: 'Not started' };

/**
 * Where a record is in its lifecycle.
 * stages: [{ id, label, state: 'complete' | 'current' | 'blocked' | 'upcoming', time?, note? }]
 */
export function StatusTimeline({ title, reference, stages = [], footer }) {
  return (
    <ResultCard title={title} reference={reference} footer={footer}>
      <div className="cb-timeline__wrap">
        <ol className="cb-timeline">
          {stages.map((stage) => (
            <li key={stage.id} data-state={stage.state} aria-current={stage.state === 'current' ? 'step' : undefined}>
              <span className="cb-timeline__bar" aria-hidden="true" />
              <span className="cb-timeline__label">{stage.label}</span>
              <span className="cb-sr-only">{STATE_TEXT[stage.state]}</span>
              {stage.time && <span className="cb-timeline__time">{stage.time}</span>}
              {stage.note && <span className="cb-timeline__note">{stage.note}</span>}
            </li>
          ))}
        </ol>
      </div>
    </ResultCard>
  );
}
