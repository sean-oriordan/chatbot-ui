// Raw model text for the Answers demo, exactly as it would arrive from the API. All data is invented.
const ui = (block) => `\n\`\`\`ui\n${JSON.stringify(block)}\n\`\`\`\n`;

const jobs = [
  ['CLOSE_MARKET', 'Close market', 'Completed', '18:00', '18:05'],
  ['LOAD_TRADES', 'Load trades', 'Completed', '18:05', '18:23', ['CLOSE_MARKET']],
  ['LOAD_PRICES', 'Load prices', 'Completed', '18:05', '18:31', ['CLOSE_MARKET']],
  ['LOAD_RATES', 'Load rates', 'Completed', '18:05', '18:14', ['CLOSE_MARKET']],
  ['CHECK_TRADES', 'Check trades', 'Completed', '18:23', '18:36', ['LOAD_TRADES']],
  ['CHECK_PRICES', 'Check prices', 'Completed', '18:31', '18:44', ['LOAD_PRICES']],
  ['BUILD_CURVES', 'Build curves', 'Late', '18:14', '19:01', ['LOAD_RATES']],
  ['MATCH_TRADES', 'Match trades', 'Completed', '18:36', '18:58', ['CHECK_TRADES']],
  ['VALUE_POSITIONS', 'Value positions', 'Failed', '19:02', '19:20', ['CHECK_TRADES', 'CHECK_PRICES', 'BUILD_CURVES']],
  ['CALCULATE_PROFIT', 'Calculate profit', 'Waiting', null, null, ['VALUE_POSITIONS']],
  ['CALCULATE_RISK', 'Calculate risk', 'Waiting', null, null, ['VALUE_POSITIONS']],
  ['SETTLE_TRADES', 'Settle trades', 'Running', '18:58', null, ['MATCH_TRADES']],
  ['CHECK_LIMITS', 'Check limits', 'Waiting', null, null, ['CALCULATE_RISK']],
  ['POST_LEDGER', 'Post to ledger', 'Waiting', null, null, ['CALCULATE_PROFIT', 'SETTLE_TRADES']],
  ['BUILD_REPORTS', 'Build reports', 'Waiting', null, null, ['CHECK_LIMITS', 'POST_LEDGER']],
].map(([id, label, status, start, end, dependsOn]) => ({ id, label, status, start, end, dependsOn }));

const minutes = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));

const nodes = jobs.map(({ id, label, status, start, end, dependsOn }) => ({
  id, label, status, dependsOn, time: end ? `${minutes(end) - minutes(start)} min` : start ? `since ${start}` : undefined,
}));

const references = ui({
  type: 'references',
  items: Object.fromEntries(jobs.map((job) => [job.id, {
    title: job.label,
    status: job.status,
    fields: [job.start && { label: 'Started', value: job.start }, job.end && { label: 'Ended', value: job.end }].filter(Boolean),
  }])),
});

const log = { label: 'Batch run log', system: 'Scheduler', readAt: '20:05', detail: 'VALUE_POSITIONS ended at 19:20 with “no EUR curve for 23 Dec”.' };
const curves = { label: 'Curve build output', system: 'Market data', readAt: '20:05', detail: 'BUILD_CURVES finished at 19:01 and wrote 11 of 12 curves. EUR was missing.' };

export const answers = [
  {
    id: 'lineage', kind: 'Lineage', question: 'What is holding up end of day?',
    thinking: 'The person wants the cause, not a list of jobs. I should find the first job that failed. VALUE_POSITIONS failed at 19:20. Its error names a missing EUR curve. BUILD_CURVES ran late and wrote 11 of 12 curves. That explains the failure. Five jobs still wait on it.',
    text: `End of day is stopped at \`VALUE_POSITIONS\`, which failed at 19:20 because the EUR curve was missing [1].\n\n\`BUILD_CURVES\` ran late and wrote only 11 of its 12 curves [2]. Five jobs can’t start until the curve is there and VALUE_POSITIONS has run again.\n${ui({ type: 'lineage', title: 'End of day, 23 December', noun: 'job', focus: 'VALUE_POSITIONS', nodes })}${references}${ui({ type: 'sources', items: [log, curves] })}${ui({ type: 'followUps', items: ['When did each job run?', 'What changed since yesterday?'] })}`,
  },
  {
    id: 'definitions', kind: 'Definitions', question: 'How are the incoming and outgoing feeds defined?',
    text: `Batch feeds are defined in database tables. Online feeds use tables plus routes set in code.\n${ui({"type": "definitions", "title": "Where each feed is defined", "groups": [{"name": "Inbound batch", "note": "Files coming in", "items": [{"what": "File patterns, folders and load steps", "name": "INBOUND_FILES", "fields": [{"label": "File pattern", "name": "FILE_PATTERN"}, {"label": "Completion file pattern", "name": "DONE_FILE_PATTERN"}, {"label": "Landing folder", "name": "LANDING_FOLDER"}, {"label": "Working folder", "name": "WORK_FOLDER"}, {"label": "Reject folder", "name": "REJECT_FOLDER"}, {"label": "Read routine", "name": "READ_STEP"}, {"label": "Load routine", "name": "LOAD_STEP"}, {"label": "Message queue", "name": "QUEUE_IN"}]}, {"what": "Runtime segments and processing flags", "name": "INBOUND_SETTINGS", "fields": [{"label": "File pattern segments", "name": "PATTERN_PART_*"}, {"label": "Controlled by manager", "name": "MANUAL_CONTROL"}]}]}, {"name": "Outbound batch", "note": "Files going out", "items": [{"what": "File registration", "name": "OUTBOUND_FILES", "fields": [{"label": "Service", "name": "SERVICE_CODE"}, {"label": "File name pattern", "name": "NAME_PATTERN"}, {"label": "File format", "name": "FORMAT"}]}, {"what": "Extract logic", "name": "EXTRACT_RULES", "fields": [{"label": "Rule set", "name": "RULE_SET"}, {"label": "Source tables", "name": "SOURCE_TABLES"}, {"label": "Release version", "name": "RELEASE"}]}, {"what": "Delivery by secure transfer", "name": "FILE_DELIVERY", "fields": [{"label": "Destination node", "name": "TARGET_HOST"}, {"label": "Target folder", "name": "TARGET_FOLDER"}, {"label": "Target file name", "name": "TARGET_NAME"}, {"label": "Transfer mode", "name": "SEND_MODE"}]}, {"what": "Batch resource limits", "name": "BATCH_LIMITS"}]}, {"name": "Online", "note": "Real-time requests", "items": [{"what": "Which partner uses which module", "name": "PARTNER_ROUTES", "fields": [{"label": "Partner", "name": "PARTNER_CODE"}, {"label": "Module", "name": "MODULE_CODE"}, {"label": "Service", "name": "SERVICE"}, {"label": "Operation", "name": "ACTION"}]}, {"what": "Queues and endpoints", "name": "SERVICE_ENDPOINTS", "fields": [{"label": "Request queue", "name": "REQUEST_QUEUE"}, {"label": "Response queue", "name": "REPLY_QUEUE"}, {"label": "Endpoint type", "name": "ADDRESS_TYPE"}, {"label": "Endpoint address", "name": "ADDRESS"}]}, {"what": "Module to back-end provider", "name": "MODULE_PROVIDERS"}]}, {"name": "Dynamic routing", "note": "Set in code, not tables", "items": [{"what": "Queues chosen by code", "name": "routes.<name>", "fields": [{"label": "Reads from", "name": "from"}, {"label": "Sends to", "name": "to"}]}]}]})}${ui({ type: 'followUps', items: ['Which inbound feeds have no completion file?', 'Which outbound feeds have no delivery set up?'] })}`,
  },
  {
    id: 'runs', kind: 'Run times', question: 'When did each job run?',
    text: `The evening was on schedule until \`BUILD_CURVES\`, which took 47 minutes [1].\n\nEverything after it moved back.\n${ui({ type: 'runs', title: 'End of day, 23 December', now: '20:05', deadline: { time: '20:30', label: 'Deadline' }, runs: jobs.filter((job) => job.start).map(({ id, label, status, start, end }) => ({ id, label, status, start, end: end ?? undefined })) })}${ui({ type: 'sources', items: [log] })}${ui({ type: 'followUps', items: ['Which jobs are slowest this month?', 'What is holding up end of day?'] })}`,
  },
  {
    id: 'overview', kind: 'Overview', question: 'How is the whole batch doing?',
    text: `The batch is mostly finished, but one job failed and two are late.\n${ui({ type: 'overview', title: 'All batch jobs at 20:05', noun: 'job', groups: [{ status: 'Completed', count: 128 }, { status: 'Running', count: 4, items: ['SETTLE_TRADES', 'SYNC_CLIENTS', 'EXPORT_POSITIONS', 'ARCHIVE_LOGS'] }, { status: 'Waiting', count: 9 }, { status: 'Late', count: 2, items: ['BUILD_CURVES', 'SYNC_CLIENTS_EU'] }, { status: 'Failed', count: 1, items: ['VALUE_POSITIONS'] }] })}${ui({ type: 'followUps', items: ['What is holding up end of day?'] })}`,
  },
  {
    id: 'comparison', kind: 'Comparison', question: 'What changed since yesterday?',
    text: `\`BUILD_CURVES\` took 36 minutes longer and lost one curve.\n\nIts settings did not change.\n${ui({ type: 'comparison', title: 'Build curves', columns: ['Yesterday', 'Today'], rows: [{ label: 'Duration', values: ['11 min', '47 min'], note: '36 min longer' }, { label: 'Curves written', values: ['12', '11'], note: 'EUR is missing' }, { label: 'Retries', values: ['0', '3'] }, { label: 'Server', values: ['batch-04', 'batch-04'] }, { label: 'Version', values: ['8.2', '8.2'] }, { label: 'Settings', values: ['Standard', 'Standard'] }] })}${ui({ type: 'followUps', items: ['Which jobs are slowest this month?'] })}`,
  },
  {
    id: 'ranking', kind: 'Ranking', question: 'Which jobs are slowest this month?',
    text: `Calculate risk is usually the slowest job, at 38 minutes.\n\nBuild curves normally takes 12, so tonight’s 47 was unusual.\n${ui({ type: 'ranking', title: 'Average run time, December', unit: 'min', highlight: 'Build curves', items: [{ label: 'Calculate risk', value: 38 }, { label: 'Load prices', value: 25 }, { label: 'Match trades', value: 21 }, { label: 'Value positions', value: 19 }, { label: 'Load trades', value: 17 }, { label: 'Build reports', value: 14 }, { label: 'Build curves', value: 12 }, { label: 'Load rates', value: 9 }] })}`,
  },
  {
    id: 'averages', kind: 'Average table', question: 'Show average run times for all jobs',
    text: `Calculate risk is the slowest on average, but Build curves has slipped the most.\n${ui({ type: 'table', title: 'Average run time, December', clickable: true, sort: { key: 'average', descending: true }, columns: [{ key: 'job', label: 'Job' }, { key: 'average', label: 'Average', type: 'bar', unit: 'min' }, { key: 'last', label: 'Last run', type: 'numeric' }, { key: 'status', label: 'Last result', type: 'status' }], rows: [['Calculate risk', 38, '40 min', 'Completed'], ['Load prices', 25, '26 min', 'Completed'], ['Match trades', 21, '22 min', 'Completed'], ['Value positions', 19, '18 min', 'Failed'], ['Load trades', 17, '18 min', 'Completed'], ['Build reports', 14, '14 min', 'Completed'], ['Build curves', 12, '47 min', 'Late'], ['Load rates', 9, '9 min', 'Completed']].map(([job, average, last, status]) => ({ id: job, job, average, last, status })) })}${ui({ type: 'sources', items: [{ label: 'December run history', system: 'Scheduler', file: 'eod_batch_run_history_extract_2026-12-23_v4_final.csv', readAt: '20:05', detail: 'Average of 16 runs for each job, 1 to 22 December.' }] })}${ui({ type: 'followUps', items: ['What changed since yesterday?'] })}`,
  },
  {
    id: 'row', kind: 'Single row', question: 'What is the status of LOAD_PRICES?',
    text: 'It finished without problems.\n\n| Job | Status | Started | Ended | Records | Next run |\n| --- | --- | --- | --- | --- | --- |\n| Load prices | COMPLETED | 18:05 | 18:31 | 48,210 | 24 Dec, 18:05 |\n',
    note: 'This is a plain Markdown table. A table with one row becomes a card, with no change to the prompt.',
  },
  {
    id: 'fact', kind: 'Single value', question: 'When did yesterday’s batch finish?',
    text: `Yesterday’s batch finished on time.\n${ui({ type: 'fact', label: 'Last job ended at', value: '20:12', status: 'On time', context: '18 minutes before the 20:30 deadline' })}`,
  },
  {
    id: 'table', kind: 'Table', question: 'List the load jobs',
    text: 'All three load jobs finished.\n\n| Job | Status | Duration | Records |\n| --- | --- | ---: | ---: |\n| `LOAD_TRADES` | COMPLETED | 18 min | 12,904 |\n| `LOAD_PRICES` | COMPLETED | 26 min | 48,210 |\n| `LOAD_RATES` | COMPLETED | 9 min | 1,066 |\n',
    note: 'Also a plain Markdown table. Statuses, number alignment and sorting are worked out from the text.',
  },
  {
    id: 'broken', kind: 'Mended block', question: 'What if the model gets the JSON wrong?',
    text: 'Small mistakes are fixed before anyone sees them.\n\n```ui\n{"type": "ranking", "title": "Average run time", "unit": "min", "items": [{"label": "Load prices", "value": 26,}, {"label": "Load trades", "value": 18}\n```',
  },
];

/** A plain answer for any job or question the demo has no script for. */
export function answerFor(question) {
  const scripted = answers.find((answer) => answer.question === question);
  if (scripted) return scripted;
  const job = jobs.find(({ id, label }) => question.includes(id) || question.includes(label));
  if (!job) return { id: 'other', question, text: 'This demo has no answer for that one. Try a question from the list.' };
  const needs = job.dependsOn?.map((id) => jobs.find((other) => other.id === id).label).join(', ');
  return {
    id: job.id, question,
    text: `Here is where it stands tonight.\n${ui({ type: 'record', title: job.label, reference: job.id, status: job.status, fields: [job.start && { label: 'Started', value: job.start }, job.end && { label: 'Ended', value: job.end }, { label: 'Needs', value: needs ?? 'Nothing' }].filter(Boolean) })}${ui({ type: 'followUps', items: ['What is holding up end of day?'] })}`,
  };
}

/** A made-up flow of 1,000 jobs, to show how Lineage copes with size. */
export function bigFlow(size = 1000) {
  const areas = ['LOAD', 'CHECK', 'MATCH', 'PRICE', 'BOOK', 'REPORT'];
  const name = (i) => `${areas[i % 6]}_${String(i).padStart(4, '0')}`;
  const stuck = new Set();
  return Array.from({ length: size }, (_, i) => {
    const needs = i < 8 ? [] : [Math.floor(i / 2) - 2, ...(i % 5 === 0 ? [i - 7] : [])];
    const failed = i === 100;
    const waiting = needs.some((n) => stuck.has(n));
    if (failed || waiting) stuck.add(i);
    const status = failed ? 'Failed' : waiting ? 'Waiting' : i % 97 === 0 ? 'Late' : 'Completed';
    return { id: name(i), status, time: waiting ? undefined : `${(i % 23) + 2} min`, dependsOn: needs.map(name) };
  });
}
