import { ResultCard } from './ResultCard.jsx';
import { StatusPill } from './StatusPill.jsx';
import './RecordCard.css';

/**
 * Key facts about one record, such as a payment, trade or client.
 *
 * headline: the one value to read first, e.g. "USD 248,500.00"
 * fields: [{ label, value }]
 * status: { label, tone }
 */
export function RecordCard({ title, reference, status, headline, headlineLabel, fields = [], footer }) {
  return (
    <ResultCard
      title={title}
      reference={reference}
      status={status && <StatusPill tone={status.tone}>{status.label}</StatusPill>}
      footer={footer}
    >
      {headline && (
        <p className="cb-record__headline">
          {headline}
          {headlineLabel && <span>{headlineLabel}</span>}
        </p>
      )}
      <dl className="cb-record__fields">
        {fields.map((field) => (
          <div key={field.label}>
            <dt>{field.label}</dt>
            <dd>{field.value}</dd>
          </div>
        ))}
      </dl>
    </ResultCard>
  );
}
