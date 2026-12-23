import { useId, useState } from 'react';
import { cx } from './cx.js';
import { Icon } from './Icon.jsx';
import './ActivityRoute.css';

const STATUS_TEXT = { done: 'Done', running: 'In progress', failed: 'Failed', waiting: 'Waiting', stopped: 'Stopped' };

/**
 * Shows which systems a request passed through, as stops on a line.
 * Open while work is running, then folds to a one-line summary.
 *
 * steps: [{ id, label, system, status, detail?, durationMs? }]
 * status: 'waiting' | 'running' | 'done' | 'failed' | 'stopped'
 */
export function ActivityRoute({ steps = [], defaultOpen }) {
  const listId = useId();
  const [userOpen, setUserOpen] = useState(defaultOpen);
  if (!steps.length) return null;

  const running = steps.find((step) => step.status === 'running');
  const failed = steps.some((step) => step.status === 'failed');
  const open = userOpen ?? (Boolean(running) || failed);

  return (
    <section className="cb-route" aria-label="Activity">
      <button
        type="button"
        className="cb-route__summary"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setUserOpen(!open)}
      >
        <span className="cb-route__glyph" aria-hidden="true">
          {steps.map((step) => <i key={step.id} data-status={step.status} />)}
        </span>
        <span>{running ? running.label : summarise(steps, failed)}</span>
        <Icon name="chevronDown" size={16} className={cx('cb-route__chevron', open && 'is-open')} />
      </button>

      <ol id={listId} className="cb-route__stops" hidden={!open}>
        {steps.map((step) => (
          <li key={step.id} className="cb-route__stop" data-status={step.status}>
            <span className="cb-route__node" aria-hidden="true">
              {step.status === 'done' && <Icon name="check" size={10} strokeWidth="3" />}
              {step.status === 'failed' && <Icon name="close" size={10} strokeWidth="3" />}
            </span>
            <div className="cb-route__body">
              <span className="cb-route__label">{step.label}</span>
              <span className="cb-sr-only">{STATUS_TEXT[step.status]}</span>
              {step.detail && <span className="cb-route__detail">{step.detail}</span>}
            </div>
            <span className="cb-route__meta">
              {step.system}
              {step.durationMs != null && <span>{formatDuration(step.durationMs)}</span>}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function summarise(steps, failed) {
  if (failed) return 'Could not reach every system';
  if (steps.some((step) => step.status === 'stopped')) return 'Stopped before finishing';
  const systems = new Set(steps.map((step) => step.system).filter(Boolean)).size;
  const total = steps.reduce((sum, step) => sum + (step.durationMs ?? 0), 0);
  const count = systems
    ? `Checked ${systems} ${systems === 1 ? 'system' : 'systems'}`
    : `Completed ${steps.length} ${steps.length === 1 ? 'step' : 'steps'}`;
  return total ? `${count} in ${formatDuration(total)}` : count;
}

function formatDuration(ms) {
  return ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`;
}
