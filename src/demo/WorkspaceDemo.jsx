import { useRef, useState } from 'react';
import { AppShell, Sidebar, Thread, useAssistant, Welcome } from '../chatbot/index.js';
import { createMockAdapter } from './mockAdapter.js';
import { savedConversations, starterPrompts } from './sampleData.js';

const adapter = createMockAdapter();

export function WorkspaceDemo() {
  const assistant = useAssistant(adapter);
  const composer = useRef(null);
  const [saved, setSaved] = useState(savedConversations);
  const [activeId, setActiveId] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const active = saved.find((item) => item.id === activeId);
  const submitting = assistant.messages.some((message) => message.blocks?.some((block) => block.status === 'submitting'));

  // A reply still in progress is dropped from the saved copy when you leave the conversation.
  const open = (id) => {
    if (submitting || id === activeId) return setMenuOpen(false);
    const messages = assistant.messages.filter((message) => message.status !== 'working');
    setSaved((all) => all.map((item) => (item.id === activeId ? { ...item, messages } : item)));
    assistant.reset(saved.find((item) => item.id === id)?.messages ?? []);
    setActiveId(id);
    setMenuOpen(false);
    if (!id) composer.current?.focus();
    return undefined;
  };

  const send = (text) => {
    if (!activeId) {
      const id = `chat-${Date.now()}`;
      setSaved((all) => [{ id, title: text, group: 'Today', messages: [] }, ...all]);
      setActiveId(id);
    }
    assistant.sendMessage(text);
  };

  const groups = ['Today', 'Earlier'].map((label) => ({ label, items: saved.filter((item) => item.group === label) }));

  return (
    <AppShell
      title={active?.title ?? 'New request'}
      sidebarOpen={menuOpen}
      onSidebarOpenChange={setMenuOpen}
      sidebar={<Sidebar groups={groups} activeId={activeId} onSelect={open} onNew={() => open(null)} />}
    >
      <Thread
        {...assistant}
        sendMessage={send}
        composerRef={composer}
        onSelectRow={(row) => send(`Show me ${row.id}`)}
        onFeedback={() => {}}
        disclaimer="Chatbot can make mistakes. Check important details before you act."
        welcome={(
          <Welcome
            description="Ask in plain English. Chatbot finds the right systems, shows you what it checked and asks before it changes anything."
            prompts={starterPrompts}
            onSelect={send}
          />
        )}
      />
    </AppShell>
  );
}
