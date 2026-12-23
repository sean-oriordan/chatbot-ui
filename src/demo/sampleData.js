// Invented records for the demo. None of this describes a real client, system or transaction.
export const payments = [
  { id: 'PMT-204817', client: 'Northmere Textiles', amount: 248500, currency: 'USD', valueDate: '23 Dec 2026', account: 'Ending 4471', beneficiary: 'Orrin Mills GmbH', status: { label: 'On hold', tone: 'warning' }, reason: 'Beneficiary name differs from the account record' },
  { id: 'PMT-204793', client: 'Calder & Voss', amount: 91240.5, currency: 'EUR', valueDate: '23 Dec 2026', account: 'Ending 0925', beneficiary: 'Pellworm Shipping', status: { label: 'Failed', tone: 'negative' }, reason: 'Beneficiary account is closed' },
  { id: 'PMT-204788', client: 'Tarn Valley Foods', amount: 12075, currency: 'GBP', valueDate: '23 Dec 2026', account: 'Ending 6310', beneficiary: 'Eskdale Packaging', status: { label: 'Failed', tone: 'negative' }, reason: 'Sort code not recognised' },
  { id: 'PMT-204761', client: 'Ostrava Instruments', amount: 530000, currency: 'USD', valueDate: '23 Dec 2026', account: 'Ending 7782', beneficiary: 'Lindqvist Optik AB', status: { label: 'Failed', tone: 'negative' }, reason: 'Missed the currency cut-off' },
  { id: 'PMT-204742', client: 'Brightwater Marine', amount: 7860.25, currency: 'EUR', valueDate: '23 Dec 2026', account: 'Ending 1108', beneficiary: 'Delmar Rope Works', status: { label: 'Failed', tone: 'negative' }, reason: 'Duplicate reference' },
];

export const money = (payment) =>
  `${payment.currency} ${payment.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

export const recordBlock = (payment) => ({
  id: `record-${payment.id}`,
  type: 'record',
  title: 'Payment',
  reference: payment.id,
  status: payment.status,
  headline: money(payment),
  headlineLabel: `${payment.client} to ${payment.beneficiary}`,
  fields: [
    { label: 'Value date', value: payment.valueDate },
    { label: 'Debit account', value: payment.account },
    { label: 'Reason', value: payment.reason },
  ],
});

export const timelineBlock = {
  id: 'timeline-204817',
  type: 'timeline',
  title: 'Progress',
  stages: [
    { id: 'received', label: 'Received', state: 'complete', time: '09:12' },
    { id: 'validated', label: 'Validated', state: 'complete', time: '09:12' },
    { id: 'review', label: 'Name check', state: 'blocked', time: '09:14', note: 'Needs a reviewer' },
    { id: 'released', label: 'Released', state: 'upcoming' },
    { id: 'settled', label: 'Settled', state: 'upcoming' },
  ],
};

export const failedTable = {
  id: 'failed-table',
  type: 'table',
  title: 'Failed payments today',
  columns: [
    { key: 'id', label: 'Reference' },
    { key: 'client', label: 'Client' },
    { key: 'currency', label: 'Currency' },
    { key: 'amount', label: 'Amount', type: 'number' },
    { key: 'reason', label: 'Reason' },
  ],
  rows: payments.filter((payment) => payment.status.label === 'Failed'),
};

export const approvalBlock = {
  id: 'approval-204761',
  type: 'approval',
  status: 'pending',
  title: 'Move value date',
  reference: 'PMT-204761',
  description: 'The payment missed today’s USD cut-off. The next open date is 24 December.',
  changes: [
    { label: 'Value date', from: '23 Dec 2026', to: '24 Dec 2026' },
    { label: 'Payment status', from: 'Failed', to: 'Queued' },
  ],
  impact: 'The beneficiary will receive USD 530,000.00 one day later than instructed.',
  confirmLabel: 'Move value date',
};

export const starterPrompts = [
  { id: 'why', kind: 'Investigate', text: 'Why is payment PMT-204817 on hold?' },
  { id: 'failed', kind: 'Find', text: 'Show me payments that failed today' },
  { id: 'move', kind: 'Change', text: 'Move PMT-204761 to the next value date' },
  { id: 'how', kind: 'Learn', text: 'How does a payment recall work?' },
  { id: 'offline', kind: 'Recover', text: 'Check the EUR account balance' },
];

const done = (id, label, system, detail, durationMs) => ({ id, label, system, detail, durationMs, status: 'done' });

export const finishedRoute = [
  done('a', 'Understood the request', 'Chatbot', 'Find the reason for a payment hold', 310),
  done('b', 'Found the payment', 'Payments ledger', 'PMT-204817, received 09:12', 640),
  done('c', 'Read the review notes', 'Name checking', 'One mismatch is open', 880),
];

export const holdAnswer = 'The payment is waiting for a reviewer.\n\nThe instruction names the beneficiary as **Orrin Mills GmbH**, but the account record says **Orrin Mühlen GmbH**.\n\nA reviewer needs to accept the name or return the payment. The USD cut-off is **17:00 today**.';

export const savedConversations = [
  {
    id: 'saved-hold', title: 'Northmere payment on hold', group: 'Earlier',
    messages: [
      { id: 's1', role: 'user', text: 'Why is payment PMT-204817 on hold?' },
      {
        id: 's2', role: 'assistant', status: 'done', steps: finishedRoute,
        blocks: [{ id: 't', type: 'text', text: holdAnswer }, recordBlock(payments[0]), timelineBlock],
        sources: [{ id: '1', label: 'PMT-204817', system: 'Payments ledger' }, { id: '2', label: 'Review note', system: 'Name checking' }],
        followUps: [{ id: 'f', text: 'Show me payments that failed today' }],
      },
    ],
  },
  {
    id: 'saved-failed', title: 'Failed payments, 23 December', group: 'Earlier',
    messages: [
      { id: 's3', role: 'user', text: 'Show me payments that failed today' },
      {
        id: 's4', role: 'assistant', status: 'done', steps: finishedRoute.slice(0, 2),
        blocks: [{ id: 't', type: 'text', text: 'Four payments failed today. Select a reference to see the details.' }, failedTable],
        sources: [], followUps: [],
      },
    ],
  },
];
