import './Mark.css';

/** Chatbot mark: one request branching to several systems. Swap for your own logo. */
export function Mark({ size = 28 }) {
  return (
    <svg className="cb-mark" width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
      <rect width="28" height="28" rx="7" fill="var(--cb-action)" />
      <g fill="none" stroke="var(--cb-on-action)" strokeWidth="2" strokeLinecap="round">
        <path d="M9 14h10M9 14c4 0 4-6 9-6M9 14c4 0 4 6 9 6" />
      </g>
      <g fill="var(--cb-on-action)">
        <circle cx="8" cy="14" r="2.6" />
        <circle cx="19.500" cy="8" r="2" />
        <circle cx="20.500" cy="14" r="2" />
        <circle cx="19.500" cy="20" r="2" />
      </g>
    </svg>
  );
}
