# Chatbot UI

React components (JSX and plain CSS) for an assistant that works on top of existing banking systems. React is the only runtime dependency. All data in the demo is invented.

```bash
npm install
npm run dev
```

The demo has four views: **Answers** (visual answers replayed from raw model text), **Workspace** (full page), **Docked** (a panel over an existing application) and **Components** (each component and its states).

To hand this to a coding agent, copy both files in `handoff` to the root of your app, along with `src/chatbot` and `skills/response-components`.

## Agent UI

`src/agent-ui` is a set of 24 parts for AI agents: thinking, actions, plans, streaming answers, questions, a prompt bar and more. Open `/agents.html` to see and try them all.

- To use it, copy `src/agent-ui` without `gallery/`. It needs React and nothing else.
- Wrap your page in `<div className="ag">`. Add `data-theme="dark"` for dark mode. Colours are variables at the top of `agent-ui.css`.
- `gallery/demos.jsx` shows the props for every part.
- For a live stream, pass `StreamingText` the text so far with `live`, and set `done` when it ends.
- `Thinking`, `ToolRun`, `TaskRows`, `TaskPlan` and `Subagents` play their steps on a timer. Replace the timer with your own events before using them for real work.

The ideas come from [Beautiful UI](https://www.beautifului.dev/), [assistant-ui Elements](https://www.assistant-ui.com/elements), [AI Elements](https://elements.ai-sdk.dev/) and [ElevenLabs UI](https://ui.elevenlabs.io/). The code here was written from scratch.

## Start here: better answers from a raw stream

`AnswerStream` replaces your Markdown component. Give it the raw text received so far:

```jsx
import { AnswerStream } from './chatbot';

<div className="cb-root">
  <AnswerStream text={rawText} streaming={isStreaming} onAsk={sendMessage} />
</div>
```

With no prompt change, it already improves what you have:

- A Markdown table with one row becomes a record card. Longer tables get status labels, number alignment and sorting.
- Names in backticks become quiet inline references, not grey code chips.
- Text appears at an even pace.

To unlock lineage, run times, comparisons and the rest, give your model `skills/response-components/SKILL.md`, as a skill or as part of the system prompt. It then adds blocks like this to its text:

````
The batch stopped at Value positions.

```ui
{"type": "lineage", "focus": "VALUE", "nodes": [{"id": "LOAD"}, {"id": "VALUE", "dependsOn": ["LOAD"]}]}
```
````

Unfinished blocks show a matching placeholder. Small JSON mistakes are mended. A block that still can't be read is left out, and `onBlockError` tells your app so it can ask the model again.

To add a component, pass `renderers={{ myType: MyCard }}` and describe its JSON in the skill file. `npm run check` tests every example in that file, and every demo answer at each point of its stream.

The model writes the values in these blocks, so tell it to copy them from tool results, as the skill file does. For figures that must be exact, build the block on your server from the tool result.

## Copy it into your project

1. Copy the whole `src/chatbot` folder into your `src`. Leave `src/demo` behind: it is only sample data and demo pages. Take `skills/response-components` too.
2. Import from the folder:

   ```jsx
   import { AssistantDock, Thread, Welcome, useAssistant } from './chatbot';
   ```

3. Give the UI a parent with a height. `AppShell` and `AssistantDock` include the required `cb-root` class. If you use a component without them, wrap it: `<div className="cb-root">…</div>`.

**What your project needs:** React 18 or later, a bundler that accepts CSS imports (Vite, Create React App and most webpack setups do), and Chrome or Edge 105 or later for container queries.

Class names start with `cb-` and variables with `--cb-`, so they should not collide with your styles. Broad rules in your app, such as `button { … }`, can still reach these components.

## Match your brand

Edit `styles/tokens.css`. Components take their colours from there. Start with `--cb-accent` (links and focus), `--cb-action` (main buttons, near-black by default) and `--cb-font`, then replace the logo in `components/Mark.jsx`.

Keep these rules when you add to it. They are what hold the look together:

- **The verdict leads.** The first paragraph of an answer is set larger. Nothing else on the page competes with it.
- **Colour means "look here".** Finished work is grey. Only running, late and failed work gets colour, always with the word beside it.
- **Evidence sits on the page.** A title, a rule, then the data. Keep boxes for things that float or take input.
- **One line-map style.** Solid dot: finished. Ring: waiting. Solid line: what a job needs. Dashed line: what waits on it.
- **Semi-bold is for titles and problems only.**

`Lineage` draws flows of up to 40 jobs whole. Above that, it shows up to 40 jobs linked to the selected one, and search and Tree still cover them all.

For dark theme, set `data-cb-theme="dark"` on `<html>`.

## Connect your backend

`useAssistant` takes an adapter with two functions. Create it once, outside your component.

```jsx
const adapter = {
  // Yield events as your service produces them.
  async *send({ text, history, signal }) {
    yield { type: 'step', step: { id: 'find', label: 'Find the payment', system: 'Payments', status: 'running' } };

    const response = await fetch('/your-endpoint', { method: 'POST', body: JSON.stringify({ text }), signal });
    if (!response.ok) throw new Error('Payments did not respond. Nothing was changed.');
    const result = await response.json();

    yield { type: 'step', step: { id: 'find', status: 'done', detail: result.reference } };
    yield { type: 'text', delta: result.answer };
    yield { type: 'block', block: { id: 'r1', type: 'record', title: 'Payment', reference: result.reference, fields: result.fields } };
  },

  // Runs when someone chooses Approve or Decline on an ApprovalCard.
  async resolveApproval({ block, decision }) {
    // Call your service here.
    return { status: decision === 'approve' ? 'approved' : 'declined', outcome: 'What happened, in one sentence.' };
  },
};

function Assistant() {
  const assistant = useAssistant(adapter);
  return <Thread {...assistant} welcome={<Welcome prompts={[]} onSelect={assistant.sendMessage} />} />;
}
```

| Event | Effect |
| --- | --- |
| `step` | Adds a stop to the route, or updates the one with the same `id` |
| `text` | Appends raw model text, including `ui` blocks |
| `thinking` | Streams the model's reasoning. Send `seconds` to end it |
| `block` | Adds a result: `record`, `table`, `timeline`, `approval` or `notice` |
| `sources` | Lists where the answer came from |
| `followUps` | Suggests next requests |

A block's other fields are the props of its component. To add your own type, pass `renderers={{ myType: ({ block }) => <MyCard {...block} /> }}` to `Thread`.

`ApprovalCard` is only the interface. Your server must still check permissions and enforce the approval.

## Prompt for another coding assistant

Paste this at work when you ask a different model to extend the UI:

> Follow the conventions in `src/chatbot`. Write one `.jsx` file and one `.css` file per component, with class names in the form `cb-component__part`. Use only the `--cb-*` variables in `styles/tokens.css` for colour, spacing, radius and type. Follow the design rules under "Match your brand". Do not add hex colours, inline styles or packages. Put structured results inside `ResultCard`, statuses in `StatusPill` and buttons in `Button`. Use one primary button per decision and name the action on it. Cover loading, empty, error and narrow-width states. Read `RecordCard.jsx` and `RecordCard.css` first and match them.
