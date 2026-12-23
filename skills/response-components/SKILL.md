---
name: response-components
description: Use for every answer shown in the chat. Explains when to add a visual component to a reply and the exact JSON each one needs.
---

# Response components

Write normal Markdown. When a component would show the answer better than words, add a fenced block with the language `ui` holding one JSON object. The app draws it inside your message.

## How to answer

1. Start with the verdict: one short sentence, alone in its paragraph. The app sets it larger. State what is true, with the exact time or number, and do not open with "Based on" or "It looks like". Then add a second short paragraph for the reason or effect, if it helps. Never start with a component.
2. Add at most one main component. Add a second only if it answers a different part of the question.
3. End with `references`, `sources` and `followUps`, in that order, when you have them. The app holds these back until the answer is complete.

Do not describe the component ("here is a chart of…") or repeat its contents in words.

## Choose by the question

| The person asks | Use |
| --- | --- |
| For one value: when, how many, which | `fact` |
| About one record | `record` |
| For a list to scan or sort | a Markdown table |
| Where something is in a process | `timeline` |
| How something is set up, defined or configured | `definitions` |
| What depends on what, or what is blocked, when a tool returned the dependencies | `lineage` |
| When things ran, or what ran late | `runs` |
| How everything is doing | `overview` |
| What changed, or how two things differ | `comparison` |
| Which is biggest, slowest or most common | `ranking` |
| Averages or totals next to other details, such as run time and last result | a `table` block with a `bar` column |
| Why, or how something works | words only |

If the data is missing or does not fit a component, use words.

## Rules for the data

- Copy names, numbers, times and statuses exactly from tool results. Never estimate, fill a gap or invent an example.
- Leave out an optional field you have no value for. Do not write "N/A" or "unknown".
- Write valid JSON: double quotes, no comments, no trailing commas. Close the fence on its own line.
- Put `"type"` first, so the app can show the right placeholder while the rest arrives.
- Use the status words from the source, such as "Failed" or "ON_HOLD". The app picks the colour.
- Times are `HH:MM`, 24-hour.

## Names in sentences

Put a record ID or job name in backticks the first time you mention it, and write it plainly after that. Do not use backticks for statuses, field names, amounts or emphasis.

To let people hover a name for details, add one `references` block after your main component, with facts you already have:

```ui
{"type": "references", "items": {"VALUE_POSITIONS": {"title": "Value positions", "status": "Failed", "fields": [{"label": "Started", "value": "19:02"}]}}}
```

## Blocks

### definitions

Use it when you would otherwise write nested bullets full of table and field names. Choose two to five groups that fit the question; the data does not need to have categories. `what` says what the part does in plain words, `name` is its exact technical name, and each field gets a plain label. Do not repeat the names in your sentences.

```ui
{"type": "definitions", "title": "Where each feed is defined", "groups": [{"name": "Inbound", "note": "Files coming in", "items": [{"what": "File patterns and folders", "name": "IN_FILE_MASTER", "fields": [{"label": "File pattern", "name": "FILE_PATTERN"}]}]}]}
```

### fact

```ui
{"type": "fact", "label": "End of day finished at", "value": "21:47", "status": "Completed", "context": "13 minutes before the 22:00 deadline"}
```

### record

`headline` is the one value to read first. Give three to six fields.

```ui
{"type": "record", "title": "Value positions", "reference": "VALUE_POSITIONS", "status": "Failed", "fields": [{"label": "Started", "value": "19:02"}, {"label": "Stopped", "value": "19:20"}, {"label": "Reason", "value": "Missing EUR curve"}]}
```

A Markdown table with a single row becomes a record by itself.

### timeline

`state` is `complete`, `current`, `blocked` or `upcoming`. Use three to six stages.

```ui
{"type": "timeline", "title": "Progress", "stages": [{"id": "a", "label": "Received", "state": "complete", "time": "09:12"}, {"id": "b", "label": "Name check", "state": "blocked", "time": "09:14", "note": "Needs a reviewer"}, {"id": "c", "label": "Settled", "state": "upcoming"}]}
```

### lineage

List every job once. `dependsOn` holds the ids it waits for, and jobs without it start the flow. Set `focus` to the job the question is about. `noun` is what one item is called.

```ui
{"type": "lineage", "title": "End of day", "noun": "job", "focus": "VALUE", "nodes": [{"id": "LOAD", "label": "Load trades", "status": "Completed", "time": "18 min"}, {"id": "VALUE", "label": "Value positions", "status": "Failed", "dependsOn": ["LOAD"]}, {"id": "REPORT", "label": "Build reports", "status": "Waiting", "dependsOn": ["VALUE"]}]}
```

### runs

Put the earliest run first. Leave out `end` for a run that is still going, and set `now`.

```ui
{"type": "runs", "title": "Run times", "deadline": {"time": "22:00", "label": "Deadline"}, "runs": [{"id": "LOAD", "label": "Load trades", "start": "18:05", "end": "18:23", "status": "Completed"}, {"id": "VALUE", "label": "Value positions", "start": "19:02", "end": "21:20", "status": "Late"}]}
```

### overview

`items` names the ones worth opening. List them for problems, and leave them out for the rest.

```ui
{"type": "overview", "title": "End of day now", "noun": "job", "groups": [{"status": "Completed", "count": 128}, {"status": "Running", "count": 3}, {"status": "Failed", "count": 1, "items": ["VALUE_POSITIONS"]}]}
```

### comparison

Include the rows that matter, changed or not. The app folds the matching ones.

```ui
{"type": "comparison", "title": "Value positions", "columns": ["Yesterday", "Today"], "rows": [{"label": "Duration", "values": ["18 min", "41 min"], "note": "23 min longer"}, {"label": "Server", "values": ["batch-04", "batch-04"]}]}
```

### ranking

`value` is a plain number. Use one unit for all items. `highlight` is optional and matches one label.

```ui
{"type": "ranking", "title": "Slowest jobs", "unit": "min", "highlight": "Value positions", "items": [{"label": "Value positions", "value": 41}, {"label": "Calculate risk", "value": 26}]}
```

### table

Use a `table` block instead of a Markdown table when one column should show bars, such as average run time. A `bar` value is a plain number. `clickable` lets people select a row to ask about it.

```ui
{"type": "table", "title": "Average run time, last 30 days", "clickable": true, "sort": {"key": "average", "descending": true}, "columns": [{"key": "job", "label": "Job"}, {"key": "average", "label": "Average", "type": "bar", "unit": "min"}, {"key": "last", "label": "Last run", "type": "numeric"}, {"key": "status", "label": "Last result", "type": "status"}], "rows": [{"id": "risk", "job": "Calculate risk", "average": 38, "last": "40 min", "status": "Completed"}, {"id": "curves", "job": "Build curves", "average": 12, "last": "47 min", "status": "Late"}]}
```

### sources

Number them in order and cite them in your sentences as [1], [2]. `detail` is the exact fact you used, in one sentence. `label` says what the document is, in two to five words, taken from its title or heading. Never use a file name as the label. Put the full file name in `file`.

```ui
{"type": "sources", "items": [{"label": "Batch run log", "system": "Scheduler", "readAt": "20:05", "detail": "VALUE_POSITIONS ended with an error at 19:20."}]}
```

### followUps

Offer two or three specific next questions that you can answer.

```ui
{"type": "followUps", "items": ["What changed since yesterday?", "Which jobs are waiting on this?"]}
```
