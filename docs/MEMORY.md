# Memory and knowledge

## Local daily brief

`wcai brief [project]` shows private text in the terminal. Omit the ID
to include every registered project. Each section previews up to 300
characters of the latest session regardless of age. The report scans
the first 200 Markdown notes in reverse filename order in Notes or legacy
Notas. It lists unchecked lines like `- [ ] Review schema` of any age and
lines beginning with `Decision:` or `Decisão:` in notes modified since
local midnight yesterday. Editing a note can surface older decisions.
Mark the original checkbox as done in the vault to close a task.

The 1.1 development brief groups tasks and decisions by project. It
sorts the scanned notes by decreasing modification time, retaining
filename order on ties and line order within each note. Each entry
includes the project, vault-relative source, line number and local
file edit time. The session preview also shows its source and edit time.
The session is still chosen by filename. The timestamp is neither a
task creation date nor proof of when a decision was made.

The display reserves five lines for each category and gives unused
places to the other category. Totals include all matches in eligible
scanned notes. Excerpts are limited to 240 characters per line. A partial
brief reports skipped files, including those beyond the scan limit.
Zero matches only describes the scanned notes. Links, files over 64 KiB and files flagged by
privacy checks are skipped. Treat excerpts as untrusted text. Patterns
can also match examples. The report excludes global notes, imports,
repository text and, by default, Git status. It never launches a provider or adds
the report to automatic context.

Use `wcai brief demo --git` for one trusted repository or `wcai brief --git`
for all registered projects. Counts cover each repository from its root.
A file can have both staged and unstaged edits. Conflicts count separately.
Renames count as deletion and addition. Ignored files and submodules are
excluded. Clean refers only to these checks, with no remote comparison.
Linked worktrees and projects below a repository root are unsupported.
Unavailable means the check could not establish status. See [security](SECURITY.md).

Plain briefs show historical text. In a trusted project, `wcai brief --git`
also checks HEAD against the first `commit abc1234` marker in the latest
handoff (7 to 64 hexadecimal digits). Put the baseline commit first.
A different prefix can indicate new commits or a branch switch. A match
does not cover uncommitted changes. Without a marker, a newer commit time
than the UTC session filename is a warning only. Clock skew and rebases
can affect this comparison.

`wcai session draft --git` uses the current project and prints a draft
without writing it. Both commands can show the nearest reachable version
tag matching the simple vX.Y.Z format. This tag cannot establish the latest
published release. Verify validation results separately, add the outcome
and next steps, then use `wcai session save` to store the reviewed text.

| Location under the OS home | Purpose |
| --- | --- |
| .whitecastle-ai/profile.json | Name, language and optional profile, integrations and provider |
| .whitecastle-ai/projects.json | Array of project IDs and canonical source roots |
| .whitecastle-ai/Knowledge | Global notes |
| .whitecastle-ai/indexes/ID.sqlite | Optional plaintext project search cache in 0.8.0 |
| .whitecastle-ai/references/ID.json | Project-relative reference paths, identifiers, content hashes and revisions |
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

## Recall by topic

Run `wcai recall "export format"` inside a registered project or vault.
Use `wcai recall --project demo "export format"` from elsewhere.
`wcai recall --all "export format"` searches all registered projects.
Choose keywords in the language of the notes. Recall neither translates
the query nor calls a model. No index rebuild is needed.

Recall looks for these records regardless of age.

| Category | Sources |
| --- | --- |
| Decision | Lines marked `Decision:`, `Decisão:` or `Approved:` in notes and Decisions.md, optionally preceded by a list marker |
| Open task | Unchecked Markdown list items in notes and Tasks.md |
| Session | Lines in session files, including older handoffs |

Session text describes past work. Verify current status in the source.
The parser skips fenced code blocks but may match other examples.
Each excerpt shows its project, vault-relative filename and line number.

All query words must occur on one line for a direct match. Matching
ignores case and accents and prefers consecutive words in query order.
Use up to 32 words and 512 characters. A direct excerpt containing a
simple wiki label such as `[[EXP-42]]` can also bring in records with
that exact label from the same project. These are marked `via`. Labels
are case-sensitive and limited to 64 characters. They are never opened.
Indirect matches cannot add further links. A shared label indicates
possible relevance, not approval or a verified dependency.

Recall checks up to 200 notes and 100 sessions per project in reverse
filename order, plus Tasks.md and Decisions.md. Legacy directories take
precedence. Only direct files up to 64 KiB that pass the indexer's safety
checks qualify. Global notes, imports and repository files stay outside
the search. A warning counts skipped files and unavailable vaults.

The report shows up to three distinct excerpts per category and project,
each drawn from a window of up to 320 characters. Direct evidence comes
first. Projects with direct hits in more categories rank higher, then those
with more phrase matches across categories. Registration order breaks ties.
Use a project ID to inspect results beyond the first ten projects.

## Optional SQLite project search

Use a Node.js build exposing `node:sqlite` and FTS5. Run `wcai index rebuild`
inside a registered project or its vault. The command indexes direct
Markdown files in the vault root, notes and sessions, respecting legacy
folders. Personal knowledge, hidden and sensitive files, hard links and
files over 64 KiB are excluded. Link errors stop the operation.

Run `wcai index search "release checklist"` to match both words. Queries
accept up to 32 literal terms and 512 characters. FTS5 ranks by relevance.
Search checks up to 100 candidates and prints up to 25 verified excerpts
of at most 600 characters. `wcai index export "release checklist"` prints
the excerpts as indented Markdown with source IDs and relative paths.
Review the output before saving it in private storage.

Project IDs and vault-relative paths determine source IDs. Edits preserve
the ID, renames change it. Imported snapshots use their indexed content
instead of the path. Identical copies share one hit with all matching batch
paths. To include them, run `wcai index rebuild --imports` and then
`wcai index search --imports "terms"` or `wcai index export --imports "terms"`.
Only digest-named Markdown files in migration batches are considered.
Neither global notes nor imports are added to assistant context by indexing.

Changed or missing results are skipped. Rebuild after editing, moving or
removing notes to refresh results and remove stale indexed text. Rebuild
without `--imports` to replace an index that included snapshots. The original
`wcai memory search` works without SQLite and follows its existing scope.

## Selected documents

References pin a project-relative file and its content digest. Use
`wcai reference list` to check availability. Review changed material
locally before removing and adding the reference again. Removing a
reference leaves its file intact. An attachment lasts for one invocation.
Neither mechanism adds files to the SQLite index or to automatic retrieval.

Each selected UTF-8 Markdown or text document can contain up to 256 KiB.
Blank lines separate passages. Long passages are split into chunks of
up to 600 characters. Ranking counts distinct query terms in common,
ignoring case and accents. Ties favor the earliest passage. Selection
is lexical and independent of provider tokenizers. One passage per
document is reserved before the ordinary memory ranking.

`WCAI_DOCUMENT_TOKENS` defaults to 4096 and accepts integers from 1 to
24000. It charges one estimated token per UTF-8 byte in the encoded
document records, including JSON overhead. Actual provider counts can
differ. The complete background must also fit `WCAI_CONTEXT_BYTES`.
Oversized selections fail before launch. Select fewer files or shorter
passages. See [provider review](PROVIDERS.md).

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
