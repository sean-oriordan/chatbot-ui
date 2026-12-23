import { PromptList } from './PromptList.jsx';
import './Welcome.css';

/** Empty state for a new conversation. */
export function Welcome({ title = 'What do you need to get done?', description, prompts, onSelect }) {
  return (
    <div className="cb-welcome">
      <h2>{title}</h2>
      {description && <p>{description}</p>}
      <PromptList prompts={prompts} onSelect={onSelect} />
    </div>
  );
}
