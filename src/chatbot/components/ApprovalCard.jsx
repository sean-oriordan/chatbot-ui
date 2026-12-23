import { Button } from './Button.jsx';
import { Icon } from './Icon.jsx';
import { ResultCard } from './ResultCard.jsx';
import { StatusPill } from './StatusPill.jsx';
import './ApprovalCard.css';

const PILLS = {
  pending: { tone: 'warning', label: 'Needs your approval' },
  submitting: { tone: 'info', label: 'Submitting' },
  approved: { tone: 'positive', label: 'Approved' },
  declined: { tone: 'neutral', label: 'Declined' },
  failed: { tone: 'negative', label: 'Not applied' },
};

/**
 * Puts a person between the assistant and any change to a system of record.
 *
 * changes: [{ label, from?, to }]
 * status: 'pending' | 'submitting' | 'approved' | 'declined' | 'failed'
 * confirmLabel: name the action, e.g. "Move settlement date"
 * outcome: sentence shown once the request is settled or has failed
 */
export function ApprovalCard({
  title, reference, description, changes = [], impact, status = 'pending',
  confirmLabel = 'Approve change', outcome, onApprove, onDecline,
}) {
  const pill = PILLS[status];
  const actionable = status === 'pending' || status === 'submitting' || status === 'failed';

  return (
    <ResultCard
      title={title}
      reference={reference}
      status={<StatusPill tone={pill.tone}>{pill.label}</StatusPill>}
      footer={actionable && (
        <div className="cb-approval__actions">
          <Button variant="primary" busy={status === 'submitting'} onClick={onApprove}>
            {status === 'failed' ? 'Try again' : confirmLabel}
          </Button>
          <Button variant="quiet" disabled={status === 'submitting'} onClick={onDecline}>Decline</Button>
        </div>
      )}
    >
      {description && <p className="cb-approval__description">{description}</p>}
      <dl className="cb-approval__changes">
        {changes.map((change) => (
          <div key={change.label}>
            <dt>{change.label}</dt>
            <dd>
              {change.from && (
                <>
                  <span className="cb-sr-only">From </span>
                  <span className="cb-approval__from">{change.from}</span>
                  <Icon name="arrowRight" size={14} />
                  <span className="cb-sr-only">to </span>
                </>
              )}
              <span className="cb-approval__to">{change.to}</span>
            </dd>
          </div>
        ))}
      </dl>
      {impact && actionable && <p className="cb-approval__impact"><Icon name="alert" size={16} />{impact}</p>}
      <p className="cb-approval__outcome" role="status">{outcome}</p>
    </ResultCard>
  );
}
