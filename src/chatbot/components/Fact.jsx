import { toneOf } from '../lib/status.js';
import { StatusPill } from './StatusPill.jsx';
import './Fact.css';

/** An answer that is one value. No card around it, so it reads as part of the reply. */
export function Fact({ value, label, status, context }) {
  return (
    <div className="cb-fact">
      {label && <p className="cb-fact__label">{label}</p>}
      <p className="cb-fact__value">{value}{status && <StatusPill tone={toneOf(status)}>{status}</StatusPill>}</p>
      {context && <p className="cb-fact__context">{context}</p>}
    </div>
  );
}
