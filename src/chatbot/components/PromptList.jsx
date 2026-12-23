import { Icon } from './Icon.jsx';
import './PromptList.css';

/**
 * Starting points or follow-ups.
 * prompts: [{ id, text, kind? }] where kind is a short verb such as "Investigate"
 */
export function PromptList({ prompts = [], onSelect, label = 'Suggested requests' }) {
  if (!prompts.length) return null;
  return (
    <ul className="cb-prompts" aria-label={label}>
      {prompts.map((prompt) => (
        <li key={prompt.id}>
          <button type="button" onClick={() => onSelect?.(prompt.text)}>
            <Icon name="arrowRight" size={14} />
            {prompt.kind && <span className="cb-prompts__kind">{prompt.kind}</span>}
            <span className="cb-prompts__text">{prompt.text}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
