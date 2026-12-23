import { useCallback, useEffect, useRef, useState } from 'react';

let counter = 0;
const newId = (prefix) => `${prefix}-${Date.now().toString(36)}-${(counter += 1)}`;

/**
 * Conversation state, independent of any backend.
 *
 * adapter.send({ text, history, signal }) returns an async iterable of events:
 *   { type: 'step', step }          add a route step, or update the one with the same id
 *   { type: 'text', delta }         append raw model text, including ```ui blocks
 *   { type: 'thinking', delta }     append reasoning, or { type: 'thinking', seconds } to end it
 *   { type: 'block', block }        add a result: { id, type: 'record' | 'table' | ... }
 *   { type: 'sources', sources }
 *   { type: 'followUps', prompts }
 * Throw to fail the turn. error.title and error.message are shown to the user.
 *
 * adapter.resolveApproval({ block, decision }) resolves to { status, outcome }.
 */
export function useAssistant(adapter, initialMessages = []) {
  const [messages, setMessages] = useState(initialMessages);
  const [status, setStatus] = useState('idle');
  const run = useRef(null);

  const patch = useCallback((id, update) => {
    setMessages((all) => all.map((message) => (message.id === id ? { ...message, ...update(message) } : message)));
  }, []);

  const start = useCallback(async (text, history) => {
    const controller = new AbortController();
    run.current = controller;
    const id = newId('assistant');
    setStatus('working');
    setMessages([...history, { id, role: 'assistant', status: 'working', steps: [], blocks: [], sources: [], followUps: [] }]);

    let result = { status: 'done' };
    try {
      for await (const event of adapter.send({ text, history, signal: controller.signal })) {
        if (controller.signal.aborted) break;
        patch(id, (message) => applyEvent(message, event));
      }
    } catch (error) {
      if (!controller.signal.aborted) result = { status: 'error', error: { title: error.title, message: error.message } };
    }
    if (controller.signal.aborted) return; // stop() or reset() already settled the turn
    patch(id, () => result);
    run.current = null;
    setStatus('idle');
  }, [adapter, patch]);

  const sendMessage = useCallback((text) => {
    const trimmed = text.trim();
    if (!trimmed || run.current) return;
    start(trimmed, [...messages, { id: newId('user'), role: 'user', text: trimmed }]);
  }, [messages, start]);

  const stop = useCallback(() => {
    run.current?.abort();
    run.current = null;
    setStatus('idle');
    setMessages((all) => all.map((message) => (message.status === 'working' ? settleStopped(message) : message)));
  }, []);

  const retry = useCallback(() => {
    if (run.current) return;
    const index = messages.map((message) => message.role).lastIndexOf('user');
    if (index >= 0) start(messages[index].text, messages.slice(0, index + 1));
  }, [messages, start]);

  const resolveApproval = useCallback(async (messageId, blockId, decision) => {
    const setBlock = (changes) => patch(messageId, (message) => ({
      blocks: message.blocks.map((block) => (block.id === blockId ? { ...block, ...changes } : block)),
    }));
    const block = messages.find((message) => message.id === messageId)?.blocks.find((item) => item.id === blockId);
    if (!block || block.status === 'submitting') return;
    setBlock({ status: 'submitting', outcome: undefined });
    try {
      setBlock(await adapter.resolveApproval({ block, decision }));
    } catch (error) {
      setBlock({ status: 'failed', outcome: error.message });
    }
  }, [adapter, messages, patch]);

  /** Replace the whole conversation, for example when switching threads. */
  const reset = useCallback((next = []) => {
    run.current?.abort();
    run.current = null;
    setStatus('idle');
    setMessages(next);
  }, []);

  useEffect(() => () => run.current?.abort(), []);

  return { messages, status, sendMessage, stop, retry, resolveApproval, reset };
}

function settleStopped(message) {
  return {
    ...message,
    status: 'stopped',
    steps: message.steps.map((step) => (step.status === 'running' ? { ...step, status: 'stopped' } : step)),
  };
}

function applyEvent(message, event) {
  switch (event.type) {
    case 'step': {
      const exists = message.steps.some((step) => step.id === event.step.id);
      return {
        steps: exists
          ? message.steps.map((step) => (step.id === event.step.id ? { ...step, ...event.step } : step))
          : [...message.steps, event.step],
      };
    }
    case 'text': {
      const last = message.blocks[message.blocks.length - 1];
      return {
        blocks: last?.type === 'text'
          ? [...message.blocks.slice(0, -1), { ...last, text: last.text + event.delta }]
          : [...message.blocks, { id: newId('text'), type: 'text', text: event.delta }],
      };
    }
    case 'thinking':
      return { thinking: { ...message.thinking, text: (message.thinking?.text ?? '') + (event.delta ?? ''), seconds: event.seconds } };
    case 'block':
      return { blocks: [...message.blocks, event.block] };
    case 'sources':
      return { sources: event.sources };
    case 'followUps':
      return { followUps: event.prompts };
    default:
      return {};
  }
}
