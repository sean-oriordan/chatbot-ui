import { forwardRef, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import { Icon } from './Icon.jsx';
import { IconButton } from './Button.jsx';
import './Composer.css';

/**
 * Message box. Enter sends, Shift+Enter adds a line.
 *
 * context: { label, onRemove? } names the record the request is about
 * hint: optional small print beside Send
 * busy: swaps Send for Stop
 */
export const Composer = forwardRef(function Composer(
  { onSend, onStop, busy = false, disabled = false, context, placeholder = 'Ask a question or describe a change', maxLength = 4000, hint },
  ref,
) {
  const [value, setValue] = useState('');
  const input = useRef(null);
  useImperativeHandle(ref, () => ({ focus: () => input.current?.focus(), setValue }), []);

  useLayoutEffect(() => {
    const el = input.current;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [value]);

  const canSend = value.trim().length > 0 && !busy && !disabled;

  const submit = (event) => {
    event?.preventDefault();
    if (!canSend) return;
    onSend?.(value.trim());
    setValue('');
  };

  const onKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) submit(event);
  };

  return (
    <form className="cb-composer" onSubmit={submit}>
      {context && (
        <div className="cb-composer__context">
          <Icon name="document" size={14} />
          <span>About <strong>{context.label}</strong></span>
          {context.onRemove && <IconButton icon="close" iconSize={12} label={`Stop using ${context.label}`} onClick={context.onRemove} />}
        </div>
      )}
      <textarea
        ref={input}
        rows={1}
        value={value}
        maxLength={maxLength}
        disabled={disabled}
        placeholder={placeholder}
        aria-label="Message Chatbot"
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={onKeyDown}
      />
      <div className="cb-composer__footer">
        {hint && <span>{hint}</span>}
        {busy ? (
          <button type="button" className="cb-composer__send" onClick={onStop} aria-label="Stop" title="Stop"><Icon name="stop" /></button>
        ) : (
          <button type="submit" className="cb-composer__send" disabled={!canSend} aria-label="Send" title="Send"><Icon name="arrowUp" /></button>
        )}
      </div>
    </form>
  );
});
