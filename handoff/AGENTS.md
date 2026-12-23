# Assistant UI: design brief

This app is an internal AI assistant. People ask it about batch jobs, data feeds, incidents and how systems are set up. The answers arrive as a raw text stream from the API and are currently drawn as plain Markdown, which looks like a demo. It is going to a product team soon, so it has to look finished and feel trustworthy.

Your job is to redesign how conversations look and behave, using small drop-in components. Keep every feature the app has today unless this file says to remove it.

## What we want it to feel like

- **The answer owns the page.** Only the user's message gets a bubble. The assistant's answer has no box, border, background or avatar: it sits directly on the page and uses the full width of the conversation column.
- **Centred.** The conversation and the prompt box share one column, centred in the space beside the sidebar, at most 880px wide. Text lines stay under about 70 characters. Tables, maps and charts use the whole column.
- **Compact.** People read this all day. Use tight rows (26 to 36px), little padding and no empty panels. The prompt box starts as one line and grows as the person types.
- **Calm, then clear.** Finished or normal things are grey. Colour appears only for running, late or failed, always with the word beside it. Buttons are near-black.
- **Confident.** The first paragraph is the verdict: one short sentence, set larger than the rest. Evidence comes under it.
- **Useful, not decorative.** Every component should answer a question faster than text would. Where it makes sense, people can click it: open a row, trace a job, sort a column, ask about an item.

Use semi-bold for titles and problems only. Do not show names in grey code chips. Do not put a card around everything.

## Building blocks

A ready-made kit may be in `src/chatbot`, with its own README. If it is there, use it and adapt it to this codebase. If it is not, build the components below to the same descriptions.

- One component per file, usable on its own, with data passed in as props. No component fetches data or knows about a particular subagent.
- Match this repository's React version, file layout, styling approach and tests. Do not add a package without asking.
- Take colours, spacing and type from one set of tokens.
- Every component must work with a keyboard, in light and dark themes, and in a narrow panel.

### Around every answer

| Part | What it does |
| --- | --- |
| **Thinking line** | Replaces "Agent is thinking". Shows one short line at a time and moves to the next as work progresses, with a soft fade. When the answer starts it folds to "Thought for 6 s", which people can open. Use the reasoning summary from the API if there is one, otherwise the real tool steps ("Reading the feed tables"). Never cycle through invented messages |
| **Placeholder** | While a component is still arriving, show a soft, blurred outline in the shape of what is coming: a table, a chart or a map. It fades into the real one. Never show half-written JSON or Markdown |
| **Streaming text** | Release words at an even pace, because chunks arrive in bursts |
| **Sources** | A quiet row under the answer: number, small document icon, short name. The numbers match markers in the text. Details below |
| **Follow-ups** | Two or three next questions as clickable lines. Rules below |
| **Feedback** | After a thumbs up or down, the icon stays filled in, including after a reload. Pressing it again clears it. Save the vote with the message |

### Inside an answer

| The person asks | Component |
| --- | --- |
| What are the average run times? | **Average table**: name, average with a bar beside the number, last run, last result. Sorted slowest first, and every column can be sorted |
| Which are slowest or biggest? | **Ranking**: bars on one scale with each value written out |
| When did things run? | **Run timeline**: every run on one clock, with the deadline marked |
| How is everything doing? | **Overview**: one small square per item, problems first and named |
| What changed? | **Comparison**: the differences, with matching rows folded away |
| One value: when, how many, which | **Fact**: one large value with a line of context |
| One record | **Record card**: a table with one row should become this automatically |
| Where is it in the process? | **Status timeline** |
| How is this set up or defined? | **Definitions**: groups, then what each part does in plain words, then its technical name. Fields open on click. This replaces nested bullets full of table names |
| What depends on what? | **Lineage**: only when a tool returned real dependencies. Never infer them |
| Why, or how does it work? | Words only |

Use at most one main component per answer. We do not want approval cards.

### Sources

Our file names are very long, so never show one as the name of a source.

- Show what the document is, in two to five words: "Inbound feed guide", not `FEED_INBND_CFG_GUIDE_v7_FINAL.docx`.
- Take that name from the document's own title or first heading. If it has neither, tidy the file name. Do not guess at what a document contains.
- Clicking a source opens the exact fact or passage used, the full file name, when it was read, and a link if there is one.
- List a file once, even if several passages came from it.
- Cite the specific document. "Knowledge base" or "Database" is too general.

### Follow-ups

Suggest a question only if it names something from this answer, one of our tools can answer it, and the reply could change what the person does next. If nothing passes, show none. "Would you like to know more?" never passes.

### When a component's data is broken

People should never see an error box or raw JSON inside an answer.

1. Fix small slips, such as a trailing comma or a missing bracket.
2. If it still can't be read, log it and ask the model once for the same content as plain Markdown, then show that.
3. If that fails too, leave it out and make sure the text does not refer to it. If the missing part was the answer itself, say so in one plain sentence with a "Try again" button. Do not hide a missing answer.

## How the model sends components

The API stream stays as it is. The model writes normal Markdown, and adds a fenced block with the language `ui` holding one JSON object. The front end parses the text on every chunk and draws each block with the matching component. Teach the model the format in its skill file or system prompt; the kit's version is `skills/response-components/SKILL.md`.

- The model copies names, times and numbers exactly from tool results. It never estimates or fills gaps.
- For large results, store the data outside the model's context and have the block carry only a reference to it. Do not make the model retype hundreds of rows.
- Never insert model output as raw HTML.

## Font

If the company design system sets a typeface, use it. Otherwise use Inter, bundled with the app and not loaded from another site, with Segoe UI as the fallback. Adding the font package needs approval. Use tabular figures wherever numbers line up.

---

## First piece of work

Delete this section when it is done.

1. **Find where each component fits.** Read the message rendering, the streaming code, the prompts and skill files, and what each subagent returns. Write `docs/component-map.md`: one row per place, with the current output, the component to use, and whether the data already exists. Base it on what the code and tools really return, and mark anything you could not confirm.
2. **Rebuild the conversation.** Remove the assistant's box, centre the column, shrink the prompt box, apply the tokens and font.
3. **Add the parts around every answer:** thinking line, placeholders, even streaming, sources, follow-ups, lasting feedback.
4. **Add the components, starting with the average table.** Then run timeline, overview, comparison, fact and definitions. Use the map to choose real questions for each.
5. **Update the prompts and skill files** so the model picks the right component, and leaves them out when words are better.

Carry on through all five without stopping for approval between them. Stop and ask only if you need a new package, a change to the API or a subagent's output, or to remove something people use.

### It is done when

- The assistant's messages have no box, and the column is centred with the sidebar open and closed.
- Real questions from the map have been run through the app, and you have looked at each result in the browser in both themes and at a narrow width.
- A stream cut off halfway, a broken block and an answer with no component all look normal.
- A thumbs up is still there after a reload.
- No source shows a raw file name until it is opened.
- Existing tests pass, and the stream parser has tests for partial and broken input.

Finish with a short summary: what changed, what you checked yourself, and what you could not check.
