# Architecture · 1.0.0

## 1.1 development · Daily review

The CLI resolves active vault folders and passes the profile language
to `workspace.js`. The same bounded local report serves the shell, local
conversation and approved workflow steps. Portuguese profiles receive
Portuguese report labels. Other profiles use English. The Git tool for
MCP retains its counts-only contract. No provider receives the report.

## Ordered local workflows

`wcai plugin preview|run ID` resolves a single user-selected JSON manifest
in the private state directory. Its numeric API version is independent
of the application version. API 1 fixes the allowed steps to brief, recall
and git. The ordered steps declare all required capabilities. The CLI
provides the registered project and any topic. The shared local workflow
runner previews and executes the same in-memory plan within each run.

With `--tool git_status`, the operator selects a single tool before the
first role. After consent, `mcp.js` starts the packaged `mcp-server.js`
over stdio in the registered root. The private MCP 2025-11-25 subset
uses initialization, discovery and one call with empty arguments.
The server reuses `gitSummary`. The client accepts only a clean state
or aggregate counts as the first optional handoff. Failure stops the run.

Agent workflows use the same entry point with a separate `--task` grammar.
Only distinct roles from the packaged catalog are accepted. Each role runs
as an independent request to the selected Ollama model. The preferred
chat provider is unchanged. The system message specifies the role and
response language. The user message contains the task and optionally
the preceding role's answer as untrusted JSON data. Earlier turns are
never automatically replayed. Each transfer needs separate approval.
The terminal shows the acting role and result. No transcript is saved.

`workflow.js` validates the complete sequence, including the recall topic,
before asking for one grant per step. The CLI resolves the current project
once and passes its ID to brief and recall. Git status uses its registered
source root. Each action runs in the requested order after all grants.
Git failure or a thrown error stops later actions. Brief and recall retain
their normal handling of missing and filtered notes. No provider is needed.

The [vision and traceability matrix](VISION.md) maps the original
architecture to current modules, technical debt and planned milestones.

Both npm binaries start cli.js under Node.js 22+. Commands resolve the
physical working directory and load local state as needed. WCAI and named
tool update checks bypass private state. Only the profile variant reads
the saved selection. There is no daemon, hosted WCAI service or background index.
The source checkout includes a self-contained, offline 1.0.0 explorer in
`docs/architecture-1.0.html`. Open the file in a browser to compare five
scenarios with the [architecture matrix](VISION.md). The accompanying
`docs/ECOSYSTEMS.md` distinguishes current data flows from proposed changes.
The [historical diagram](https://github.com/WhitecastlePT/whitecastle-ai/blob/v0.9.0/architecture.png)
shows the earlier 0.5.0 design.

## Manual recovery for the 1.0.0 milestone

The operator controls file selection and transfer. A project ID can stay
the same while its registered source path changes. The destination keeps
its own identity, credentials and provider selection.

```mermaid
flowchart TD
  Settings[Selected preferences] --> Export[Export portable JSON]
  Export --> Review[Review destination plan]
  Review -->|Approve| Profile[Local profile]
  Source[Destination source directory] --> Register[Register or verify local mapping]
  Register --> Vault[Destination vault]
  Backup[Reviewed notes and handoffs] --> Compare[Verify files and check conflicts]
  Vault --> Compare
  Compare -->|Different local copy| Keep[Preserve both for review]
  Compare -->|Missing files| Copy[Copy without replacement]
  Copy --> Offline[Check offline search and resume]
  Offline --> Preview[Review actual context]
  Preview -->|Approve once| Provider[Selected provider]
```

See the [manual procedure](INSTALL.md) and [acceptance evidence](DEVELOPMENT.md).

## Project indexing in 0.8.0

The CLI resolves the current registered vault and legacy folders before
loading the optional index module. A rebuild creates a private temporary
database, commits the FTS5 documents and provenance rows, closes the file
and replaces the previous index under a per-project writer lock.
Search enumerates eligible vault paths and rechecks matching documents.
The context builder remains independent of the database.

The `recall` route reuses the indexer's Markdown eligibility checks without
opening SQLite. It reads a bounded snapshot of each selected vault, ranks
direct matches, then looks for shared wiki labels in that same snapshot.
Only the best ten project reports are retained. The CLI prints results
locally without changing the active project, brief or provider context.

## Maintenance in 0.7.0

The original overview is supplemented by these maintenance paths.

```mermaid
flowchart LR
  CLI[wcai] --> Check[Approved metadata check]
  Check --> Preview[Version comparison and preview]
  CLI --> Archive[Local npm archive and trusted checksum]
  Archive --> Inspect[Verify and review]
  Inspect --> Consent[Replacement approval]
  Consent -->|Codex| Install[Global npm replacement]
  Consent -->|WCAI| Journal[WCAI recovery record]
  Journal --> Install
  Install --> Verify[Check manifest and CLI version]
  Journal --> Restore[Approved restore from previous archive]
  Restore --> Verify
  CLI --> Import[Review preference file and local plan]
  Import --> Save[Confirm and save local profile]
  CLI --> Export[Export selected preferences]
```

WCAI writes the recovery record before replacing its own installation
and clears it after successful verification. Codex recovery is manual.

## Implemented boundaries

The Antigravity adapter invokes the native agy executable. For one-shot
requests it writes a single user event to stdin, bounds the event stream
and prints only the successful response. Interactive chat uses the native
terminal. Account actions are separate from discovery and model requests.

Gemini uses the native CLI adapter. Ollama and OpenAI-compatible endpoints
share the bounded HTTP transport and in-memory dialogue in `chat-api.js`.
Only the latter reads the dedicated API configuration. Neither adapter
chooses a fallback provider.

The Ollama adapter in `ollama.js` uses Node HTTP directly. The provider
layer retains launch and context authorization, including attachment
review. Model selection stays in the machine profile. No CLI process,
automatic download, background service startup or fallback is involved.

On interactive repeat launches, `conversation.js` routes fixed Portuguese
and English question patterns to brief and recall. Other text is a local
keyword search. This loop has no model or persistent transcript. Project
selection lasts only for this process. Explicit dashboard and redirected
invocations retain their single-screen behavior.

The explicit `brief` route passes registered vault sources to
`workspace.js`. It reads local Markdown independently of the index and
provider context. The dashboard advertises the command without processing
other projects' notes.

Only the explicit `--git` option enables the local Git adapter in
`workspace.js`. It reduces NUL-delimited porcelain records to counts
and checks HEAD and the nearest version tag for briefs and session drafts.
Git history and approved Markdown remain separate. Drafts are never saved automatically.
The report remains independent of provider context and the SQLite index.

| Module | Responsibility |
| --- | --- |
| start.cmd and start.sh | Check the local Node.js runtime and start the source CLI without npm |
| cli.js | Command routing, input validation, profile persistence, project lookup, stack detection and Markdown search |
| storage.js | Path checks, bounded private reads, directory locks, atomic JSON and Markdown writes |
| setup.js | Profile validation, default integrations and interactive setup |
| projects.js | Canonical path containment and registration checks |
| vault-core.js, vault.js and catalog.json | Shared vault operations, staged registration and recovery, legacy entry point and reviewed templates |
| workspace.js | Dashboard, session commands and desktop URI dispatch |
| context.js | Compose, rank, filter and explain a bounded context snapshot |
| documents.js | Pin project references, validate selected sources, rank passages and verify freshness after approval |
| project-index.js | Explicit project index rebuild, FTS5 search, source verification and Markdown excerpt export |
| recall.js | Local topic matching, within-project label associations, ranked project reports and explicit imported topic review |
| redaction.js | Shared sensitive names and credential checks, plus control character screening for provider context |
| launchers.json and launchers.js | Packaged provider and npm entry metadata with validation |
| providers.js | Passive inspection, JSON and text presentation, adapter requests and authorization by action and resource |
| execution.js | Terminal dialogue, command lookup, AbortSignal cancellation and shell-free process I/O |
| diagnostics.js | Passive PATH, PATHEXT, alias and npm entry checks, terminal color policy and platform information |
| versions.js | Node.js and tool requirements, one-time minimums, approved version checks and limits of CLI readiness evidence |
| updates.js | Approved WCAI release metadata lookup and local comparison without loading private state |
| upgrade.js | Verify a supplied archive, serialize global npm changes, record WCAI recovery state and verify the installed entry point |
| preferences.js | Transfer allowlisted fields and preview destination integrations before profile persistence |
| tool-updates.js | Scope package queries to detected integrations, request consent and compare manager records using the metadata reader in install.js |
| install.js | Profile and catalog plans, separate metadata and installation recipes, terminal approval and post-install detection |
| migrate.js | Discover, preview and stage reviewed snapshots with manifests and content checks |

## Request flow

Source launchers resolve Node.js without invoking a package manager.
They run a fixed version check before loading ESM. Bare CLI startup owns
the choice between setup, dashboard and non-interactive status. Profile
writes compare validated values under the lock and skip unchanged data.

1. Resolve the deepest registered project or matching vault. Outside a
   project the profile and packaged catalog are available globally.
2. Select the explicit or saved adapter. Resolve its executable without
   reading authentication state. Fail closed if no supported adapter exists.
3. For optional context, build a single local snapshot. Rank scoped Markdown
   with the request terms. Omit imports and global notes. The CLI uses the
   same builder for preview, explanation and execution.
4. A terminal user sees a summary and can inspect the complete in-memory
   snapshot, share it once, proceed without it or cancel. An explicit option
   approves one ordinary invocation. Explicit documents always require
   terminal review. Removing a selection rebuilds the displayed snapshot.
   After approval the launcher rechecks selected documents and references
   before using the reviewed text. No prompt files are written to the project.
5. The native process owns authentication, access policies and model calls.
   WCAI propagates its status. A reviewed summary enters Markdown only when
   explicitly saved, independently of any provider session identifier.

Both CLI entry points use the same vault implementation. Under the init
lock, WCAI builds a complete sibling directory and renames it into place.
Project registration records the source path and staged directory identity
before publication. A retry can finish publication or registry persistence.
Legacy creation has no registry and no pending registration. See the
[recovery procedure](SECURITY.md) for stale locks and untracked staging folders.

Each synchronous discovery batch prepares the search path once and probes
each distinct tool once. Results live only in that batch. The pre-install
check and post-install verification each start a new lookup.

Interactive setup passes the saved selections to the same preview used by
`install --profile --dry-run`. Only known integrations enter discovery.
The preview returns before confirmation or execution. Profile apply builds
a fresh plan and passes its displayed commands to the same approval and
execution path as single-tool and all-tools installations.
Source checks reuse the selection and package IDs but resolve query
commands separately. Only the displayed query arguments enter the bounded
metadata reader. Results are transient and never trigger installation.

Update checks and previews share the same consent and lookup paths.
`updates.js` builds a GitHub release link from a validated stable version.
`tool-updates.js` combines the selected recipe and parsed manager records
with local impact and recovery guidance. Previews never repeat the lookup
or persist an executable plan.

`vault open` resolves a registered WCAI folder and checks `Project.md`.
Windows uses the vault name only when Obsidian's local list confirms a
unique folder match and the name cannot be mistaken for a vault ID.
Otherwise the URI identifies the note by absolute path. Windows PowerShell
checks the protocol and dispatches the request. Linux and WSL2 use
`xdg-open` and macOS uses `open` with the absolute note path. The CLI
observes only the launcher result.

## Planned interfaces

Further provider adapters will reuse the preparation and launch boundary.
Semantic retrieval, third-party MCP servers, executable plugins,
editor extensions, migration rollback and upgrades through other package managers remain planned.
Each needs scoped permissions, denial tests and an offline path.

See [security](SECURITY.md), [memory](MEMORY.md), [providers](PROVIDERS.md),
[installation](INSTALL.md) and [roadmap](../ROADMAP.md).

<details>
<summary>Diagram source and editing prompt</summary>

The built-in image generator used the 0.4.0 architecture.png as the visual
reference for `architecture.png` in the checkout. Review labels against
the module table after any future edit.

```text
Update this Whitecastle AI diagram for 0.5.0. Preserve its navy background, clean white sans serif text, teal solid rounded boxes and gold dashed planned boxes. Title "Whitecastle AI / Architecture 0.5.0". Legend "SOLID · Implemented" in teal and "DASHED · Planned" in gold. Centered balanced layout. User / wcai CLI → Whitecastle Core (Profile · Project · Stack). Three parallel solid branches below Core: "Markdown vault" with "Notes · Sessions · Obsidian", "Context engine" with "Ranking · Preview · Consent", "Local tools" with "Dashboard · Assisted install". Beneath vault, solid "Agents and skills". Beneath context, solid "Provider adapters" with "Codex CLI · Claude Code". Keep all these implemented boxes solid teal. Bottom row ONLY in dashed gold: "SQLite index", "Gemini · Ollama · Local models", "Orchestration · MCP". Omit old labels and other features. No extra text.
```

</details>

## Imported topics in 1.1 development

`migrate.js` reuses the project Imports batches for Obsidian sources.
The plan binds vault membership and snapshot digests. Source paths are
display metadata only. Explicit `migrate --topics` verifies the batch ID,
project and stored snapshot hashes before grouping labels in memory.
Hashes detect changes but do not authenticate authors. No imported label
becomes an active link, instruction, task or session.
