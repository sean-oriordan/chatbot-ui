import { approvalBlock, failedTable, holdAnswer, payments, recordBlock, starterPrompts, timelineBlock } from './sampleData.js';

/**
 * Stands in for the real backend. Replace it with an adapter of the same shape:
 * see README.md, "Connect your backend".
 */
export function createMockAdapter() {
  let balanceAttempts = 0;

  async function* send({ text, signal }) {
    const wait = (ms) => pause(ms, signal);

    async function* step(id, label, system, detail, durationMs) {
      yield { type: 'step', step: { id, label, system, status: 'running' } };
      await wait(durationMs);
      yield { type: 'step', step: { id, label, status: 'done', detail, durationMs } };
    }

    async function* say(copy) {
      for (const word of copy.match(/\s*\S+/g)) {
        await wait(24);
        yield { type: 'text', delta: word };
      }
    }

    const query = text.toLowerCase();
    const payment = payments.find((item) => query.includes(item.id.toLowerCase()));
    await wait(450);

    if (/balance/.test(query)) {
      yield* step('intent', 'Understand the request', 'Chatbot', 'Read a EUR account balance', 380);
      yield { type: 'step', step: { id: 'balance', label: 'Read the balance', system: 'Account records', status: 'running' } };
      await wait(1100);
      balanceAttempts += 1;
      if (balanceAttempts % 2 === 1) {
        yield { type: 'step', step: { id: 'balance', status: 'failed', detail: 'No response after 1.1 s', durationMs: 1100 } };
        const error = new Error('Account records did not respond. Nothing was changed. This demo succeeds on the second try.');
        error.title = 'The balance could not be read';
        throw error;
      }
      yield { type: 'step', step: { id: 'balance', status: 'done', detail: 'Balance as of 14:32', durationMs: 1100 } };
      yield* say('The EUR account holds **EUR 1,204,380.16** available, as of 14:32 today.');
      return;
    }

    if (payment && /move|change|next value/.test(query)) {
      yield* step('intent', 'Understand the request', 'Chatbot', `Change the value date of ${payment.id}`, 420);
      yield* step('ledger', 'Find the payment', 'Payments ledger', `${payment.client}, ${payment.status.label.toLowerCase()}`, 700);
      if (payment.id !== approvalBlock.reference) {
        yield* say('This demo can only prepare a date change for `PMT-204761`. Here is the payment you asked about.');
        yield { type: 'block', block: recordBlock(payment) };
        return;
      }
      yield* step('calendar', 'Check the next open date', 'Settlement calendar', '24 December is open for USD', 560);
      yield* say('I’ve prepared the change. Nothing will move until you approve it.');
      yield { type: 'block', block: { ...approvalBlock, id: `approval-${Date.now()}` } };
      return;
    }

    if (payment) {
      const held = payment.id === 'PMT-204817';
      yield* step('intent', 'Understand the request', 'Chatbot', `Look into ${payment.id}`, 380);
      yield* step('ledger', 'Find the payment', 'Payments ledger', `${payment.client}, ${payment.status.label.toLowerCase()}`, 720);
      if (held) yield* step('review', 'Read the review notes', 'Name checking', 'One mismatch is open', 860);
      yield* say(held ? holdAnswer : `This payment failed. ${payment.reason}.`);
      yield { type: 'block', block: recordBlock(payment) };
      if (held) yield { type: 'block', block: timelineBlock };
      yield { type: 'sources', sources: [
        { id: 'ledger', label: payment.id, system: 'Payments ledger' },
        ...(held ? [{ id: 'review', label: 'Review note', system: 'Name checking' }] : []),
      ] };
      yield { type: 'followUps', prompts: payment.id === approvalBlock.reference ? [starterPrompts[2]] : [starterPrompts[1]] };
      return;
    }

    if (/fail/.test(query)) {
      yield* step('intent', 'Understand the request', 'Chatbot', 'Failed payments with today’s value date', 400);
      yield* step('ledger', 'Search payments', 'Payments ledger', `${failedTable.rows.length} matches`, 940);
      yield* say('Four payments failed today. Select a reference to see the details.');
      yield { type: 'block', block: failedTable };
      yield { type: 'sources', sources: [{ id: 'ledger', label: 'Payment search', system: 'Payments ledger' }] };
      yield { type: 'followUps', prompts: [starterPrompts[2]] };
      return;
    }

    if (/recall|how does/.test(query)) {
      yield* step('guides', 'Search the guides', 'Process library', 'Payment recall guide', 620);
      yield* say('A recall asks the receiving bank to send a payment back.');
      yield { type: 'text', delta: '\n\n' };
      const points = ['Confirm that the payment has **settled**.', 'Record the reason for the recall.', 'Send the request to the receiving bank.', 'Wait for its answer. It can decline.'];
      for (const [i, point] of points.entries()) yield* say(`\n${i + 1}. ${point}`);
      yield { type: 'text', delta: '\n\n' };
      yield* say('This is sample text for the demo, not a real procedure.');
      yield { type: 'sources', sources: [{ id: 'guide', label: 'Payment recall guide', system: 'Process library' }] };
      return;
    }

    yield* say('This demo runs on scripted answers, so it can’t handle that request yet. Try one of these.');
    yield { type: 'followUps', prompts: starterPrompts.slice(0, 4) };
  }

  async function resolveApproval({ decision }) {
    await pause(900);
    return decision === 'approve'
      ? { status: 'approved', outcome: 'The value date is now 24 Dec 2026 and the payment is queued. (Demo only.)' }
      : { status: 'declined', outcome: 'You declined the change. The payment was left as it was.' };
  }

  return { send, resolveApproval };
}

function pause(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new Error('Stopped'));
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => { clearTimeout(timer); reject(new Error('Stopped')); }, { once: true });
    return undefined;
  });
}
