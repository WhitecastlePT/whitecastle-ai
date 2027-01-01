# Memory and knowledge

| Location under the OS home | Purpose |
| --- | --- |
| .whitecastle-ai/profile.json | Name, language and optional profile, integrations and provider |
| .whitecastle-ai/projects.json | Array of project IDs and canonical source roots |
| .whitecastle-ai/Knowledge | Global notes |
| .whitecastle-ai/stack.json | Optional local overrides for stack.json |
| WhitecastleWorkspaces/ID | Obsidian-compatible project vault and assistant templates |
| WhitecastleWorkspaces/ID/Notes | Project notes and reviewed decisions |
| WhitecastleWorkspaces/ID/Sessions | Timestamped handoffs and development history |
| WhitecastleWorkspaces/ID/Imports/PLAN | Manifest, review checklist and untrusted snapshots |

Existing Notas and Sessoes folders take precedence. New notes are UTF-8
Markdown with timestamp and random suffix. Session and memory commands accept
a single line up to 8,000 characters. For a useful handoff record decisions,
evidence, uncertainty and next action. Longer decisions can be edited in the
vault. Shared architecture belongs in reviewed repository documentation.

Resume selects the latest session by filename. Search scans global notes and
the current project's root Markdown, notes, sessions and imported snapshots.
Use --all to explicitly include other projects. Search stops after 25 matching
lines and reads files up to 1 MiB. Imports deduplicate identical content
within one batch. Different plans remain independent. Missing vaults produce
a warning on stderr. Search continues with the remaining in-scope sources.
Link and permission errors still stop the search.

Back up both private roots together. Registry paths are machine-specific.
No background synchronization or indexing runs. See the roadmap for proposed
retrieval and synchronization work.

## Context and explicit handoffs

Use `wcai session save "Reviewed summary"` or enter the summary at the
terminal with `wcai session save`. Saving is your approval to store a note.
It grants no transmission permission. `wcai session list` shows filenames,
`wcai session show [filename]` reads a listed entry and `wcai session resume [id]`
reads the latest. The original `wcai session "summary"` and `wcai resume [id]`
remain available. Use `wcai session -- "show"` for a literal command word.

`wcai context` and `wcai context preview` print local background.
Append the same quoted question to `context preview` and `context explain`
to inspect the ranking used by ask. Outside a project only identity,
response language and catalog IDs are eligible. In the current vault edit
Project.md to replace the entire sample, including the placeholder line.
Add the following optional files alongside it.

| File | Eligible example |
| --- | --- |
| Decisions.md | `- Approved: Keep exports in UTF-8` |
| Tasks.md | `- [ ] Verify accented names` |

Only explicitly marked decisions and unchecked tasks in these files qualify.
Review the whole project Notes directory before sharing. WCAI considers the
first 100 direct Markdown notes in descending filename order. Prefer short,
self-contained notes. Keep unrelated information in a separate location.
Neither imported snapshots nor global knowledge enter automatic retrieval.

Base priorities are 200 for identity and project, 180 for stack, 130 for
the latest handoff, 75 for description, 70 for approved decisions, 65 for
pending tasks, 60 for each catalog and 40 for notes. Each distinct matching
word of two or more letters or digits adds five points up to 40. Equal
scores preserve source order. Complete records with duplicate normalized
text are skipped. A record too large for the remaining budget is omitted.
Inspect the explanation and increase the budget for a long handoff.

Set `WCAI_CONTEXT_BYTES` to an integer from 512 to 24000. The default 8192
bytes covers UTF-8 instructions and JSON records, excluding your question
and provider overhead. Files larger than 64 KiB, multi-link files, common
sensitive names and credential patterns are excluded. Unsafe symbolic paths
can stop construction. Screening is heuristic. Review the actual text.
