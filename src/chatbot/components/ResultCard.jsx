import { useId } from 'react';
import './ResultCard.css';

/** Shared frame for structured results. Use it for your own result types too. */
export function ResultCard({ title, reference, status, footer, flush = false, children }) {
  const titleId = useId();
  return (
    <section className="cb-result" aria-labelledby={titleId}>
      <header className="cb-result__header">
        <div className="cb-result__heading">
          <h3 id={titleId}>{title}</h3>
          {reference && <span className="cb-result__reference">{reference}</span>}
        </div>
        {status}
      </header>
      <div className={flush ? undefined : 'cb-result__body'}>{children}</div>
      {footer && <footer className="cb-result__footer">{footer}</footer>}
    </section>
  );
}
