import { useState } from 'react';
import { AssistantDock, IconButton, Thread, useAssistant, Welcome } from '../chatbot/index.js';
import { createMockAdapter } from './mockAdapter.js';
import { money, payments, starterPrompts } from './sampleData.js';

const adapter = createMockAdapter();

/** Shows the assistant on top of a plain, older-style enquiry screen. */
export function DockedDemo() {
  const assistant = useAssistant(adapter);
  const [open, setOpen] = useState(true);
  const [selected, setSelected] = useState(payments[0]);
  const [useContext, setUseContext] = useState(true);

  // Tell the assistant which record "this" refers to, unless the user removed it.
  const send = (text) => {
    const needsReference = useContext && /\bthis payment\b/i.test(text);
    assistant.sendMessage(needsReference ? text.replace(/this payment/i, `payment ${selected.id}`) : text);
  };

  const select = (payment) => {
    setSelected(payment);
    setUseContext(true);
  };

  return (
    <div className="legacy">
      <header>PAYMENT ENQUIRY<span>Existing application (mock-up)</span></header>
      <div className="legacy__form">
        <dl>
          {[['Reference', selected.id], ['Client', selected.client], ['Beneficiary', selected.beneficiary], ['Amount', money(selected)], ['Value date', selected.valueDate], ['Status', selected.status.label]].map(([label, value]) => (
            <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
          ))}
        </dl>
      </div>
      <div className="legacy__table">
        <table>
          <thead><tr><th>Reference</th><th>Client</th><th>Amount</th><th>Status</th></tr></thead>
          <tbody>
            {payments.map((payment) => (
              <tr key={payment.id} data-selected={payment === selected || undefined}>
                <td><button type="button" onClick={() => select(payment)}>{payment.id}</button></td>
                <td>{payment.client}</td><td>{money(payment)}</td><td>{payment.status.label}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <AssistantDock
        open={open}
        onOpenChange={setOpen}
        actions={assistant.messages.length > 0 && <IconButton icon="plus" label="New request" onClick={() => assistant.reset()} />}
      >
        <Thread
          {...assistant}
          sendMessage={send}
          onSelectRow={(row) => send(`Show me ${row.id}`)}
          onFeedback={() => {}}
          context={useContext ? { label: selected.id, onRemove: () => setUseContext(false) } : undefined}
          welcome={(
            <Welcome
              title="Ask about what’s on screen"
              description="Pick a payment behind this panel, then ask about it."
              prompts={[...(useContext ? [{ id: 'this', text: 'What happened to this payment?' }] : []), ...starterPrompts.slice(1, 3)]}
              onSelect={send}
            />
          )}
        />
      </AssistantDock>
    </div>
  );
}
