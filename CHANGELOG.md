# Changelog

## 1.1.0 · Unreleased

- Preview Obsidian vaults with `migrate --vaults` and review approved
  snapshots by topic with `migrate --topics` in the current project.
- Show local edit times, source lines, separate totals and incomplete
  coverage in English and Portuguese briefs. Keep open tasks visible
  alongside decisions from recently edited notes.
- Declining Git at the local prompt still shows the notes-only brief.
  The local Git comparison remains separate from MCP and model input.

## 1.0.0 · 2027-01-02

- Explain how to run a workflow when a shell command is pasted into local
  conversation. Clarify the limits of Git counts in the first role preview.

- Document the setup and maintenance sequence. Exercise first launch
  through simulated npm recovery with an existing tool and saved session.

- Document selective project recovery across computers and rehearse
  legacy Markdown transfer, collision handling and provider continuity
  with isolated profiles.

### Known limitations

- Fresh-account upgrades on each target and recovery on independent
  hardware remain unverified. WSL2 coverage is limited to targeted checks.
- Recovery is manual. MCP supplies aggregate Git status only. Plugins
  compose approved local steps. Ollama coordinates agent roles locally.
- Gemini CLI sign-in depends on the account. Ollama passed on retry.
  See the [acceptance review](docs/DEVELOPMENT.md) for platform evidence.

## 0.9.0 · 2027-01-02

- Load local API 1 JSON plugins for ordered brief, recall and Git status
  operations. Validate each plan and collect all grants before execution.

- Offer Git counts through a bundled MCP server with separate approval
  for reading status and sharing the result with the first Ollama role.

- Coordinate catalog roles through separate Ollama turns. Preview each
  transfer, remove the preceding response or cancel before sending.

- Preview and run ordered project-local brief, Git status and topic recall
  steps. Validate the entire plan and require separate grants before execution.

## 0.8.0 · 2027-01-02

- Integrate Google Antigravity CLI as a separate provider. Support native
  account actions, structured single requests and reviewed interactive chat.

- Add interactive Ollama library downloads with explicit tags, duplicate
  checks and verification against the local model inventory.

- Add Gemini CLI and OpenAI-compatible Chat Completions adapters for
  reviewed chat and single requests. Keep API credentials outside profiles.

- Add loopback Ollama inventory, model selection, ask and multi-turn chat.
  Keep model selection separate from the provider preference.

- Start an interactive local conversation after the dashboard on subsequent
  launches. Support Portuguese and English shortcuts and explicit native chat.

- Check saved session freshness with `brief --git` and prepare a local
  summary with `session draft --git`. Saving remains explicit.

- Find decisions, open tasks and session excerpts by topic with `wcai recall`.
  Support explicit cross-project lookup, local wiki labels and file citations.

- Add `wcai brief [project] --git` for local staged, unstaged, untracked
  and conflicted file counts without exposing filenames.

- Review latest handoffs, unchecked tasks and recent decision notes
  locally across registered projects with `wcai brief [project]`.

- Select project Markdown and text passages with `--ref` or `--attach`.
  Preview the exact background, remove documents and approve one request.
  Cancel sharing if the selected content or saved reference changes.

- Add manual SQLite FTS5 indexing, local project search and Markdown
  excerpt export. Recheck live sources before showing hits. Require
  explicit inclusion of imported snapshots at build and query time.

## 0.7.0 · 2027-01-01

- Compare the running WCAI version with the latest stable GitHub release
  using `wcai update --check` after terminal confirmation.
- Check package versions or revisions for one detected tool or the saved
  selection. Display metadata commands for approval and flag uncertain
  results for manual review. No upgrades are applied.
- Preview the source, versions, potential impact and manual recovery
  options with `wcai update --preview [tool|--profile]`.
- Verify local archives and require separate approval to upgrade unlinked
  global npm installations of WCAI or Codex. Record interrupted WCAI
  upgrades for explicit recovery from an independent checkout.
- Transfer selected language and integration preferences with local review.
- Windows to Ubuntu WSL2 transfer passed. Testing on a second physical
  computer remains open. Recovery after a missing manifest was simulated.

## 0.6.0 · 2027-01-01

- Recognize the Gemini CLI npm bundle and standard Windows installation
  paths for Ollama, Docker Desktop and Python 3.13 before PATH refresh.

- Validate packaged provider and npm launcher data. Add versioned JSON
  for passive provider inspection while keeping native request output.
- Share provider action and resource checks, structured request results
  and AbortSignal cancellation across Codex and Claude Code.
- Share storage checks, locks and atomic writes with the legacy vault
  command. Stage vaults and resume matching interrupted registrations.
- Check package listings for missing profile tools with a separate
  terminal confirmation. Identify APT results as local cache evidence.
- Start a source copy with `start.cmd` or `bash ./start.sh`. Explain how
  to recover missing Node.js and keep local setup usable without npm.
- Keep the existing profile file when setup repeats the same choices.
- Distinguish launcher discovery, failed CLI checks and recognized version
  responses. Report unchecked authentication, models and Docker service.
- Apply the saved profile plan with explicit terminal approval. Show the
  required managers, verify launchers and skip detected tools on retry.
- Compare a named tool with a one-time numeric minimum and flag Python
  versions below the Python 3 target for manual review.
- Add opt-in version checks for saved integrations or a single tool. Compare
  the running Node.js version with the declared package requirement.
- Preview saved integrations with `wcai install --profile --dry-run` or
  during interactive setup. The preview respects overrides and empty lists.
  Existing single-tool and all-tools installation commands are unchanged.

Windows 11 acceptance used an existing installation. The Full profile
installed four missing tools and a repeat run made no changes. Docker
Engine and the Ollama API responded. Fresh-machine setup was skipped.
No model download or live inference was part of this acceptance run.

## 0.5.0 · 2027-01-01

- Documented the [architectural vision](docs/VISION.md), component maturity
  and the shared development handoff procedure for Codex and Claude Code.
- Preserved option-like text in questions and aligned terminal color handling.
- Fixed `wcai vault open` opening Documents on Windows. The command now
  checks the protocol, uses PowerShell Start-Process and reports failed
  dispatches. Duplicate vault names use an absolute note path.
- Unified credential screening for migration and context. Preview sources
  again before applying earlier migration plans.
- Reused tool discovery within each report or plan. Verification after
  installation always reads fresh filesystem evidence.
- Kept memory search available when a vault is missing. Added recovery
  guidance for concurrent profile writes and project registration.
- Added one-shot cancellation and an optional ask timeout. Chat retains
  native terminal control and has no deadline.
- Isolated test environments and excluded the repository diagram from
  the private npm package.
- Added native Codex and Claude Code chat and one-shot execution with explicit
  provider selection and per-call approval for sharing local context.
- Added deterministic context preview, explanations and a UTF-8 byte budget.
- Added session browsing and reviewed handoffs across providers.
- Added a terminal dashboard, command suggestions and vault opening.
- Added assisted installation plans with terminal confirmation and detection
  after installation. Setup and diagnostics remain passive.
- Fixed WinGet detection for Windows App Execution Aliases. Discovery
  respects PATHEXT, rejects the working directory and distinguishes
  detected files from supported launchers. Runtime health stays unchecked.
- Expanded the dashboard with stack, note and session counts, vault state,
  provider availability, missing tools, narrow layouts and ASCII separators.
- Added a consent summary with full review, one-time approval, continuation
  without context and cancellation by default.
- Moved approved Claude chat background to stdin on Linux and WSL2.
  Codex and Windows Claude chat warn about process argument visibility.
- Preserved existing registry, Markdown storage and redirected status output.
  Use `wcai session -- "list"` for a literal summary matching a new subcommand.

## 0.4.0

- Added local setup profiles, non-interactive options and tool diagnostics.
- Added provider discovery and preference storage. Model execution remains pending.
- Enabled registering the source checkout and strengthened project path checks.
- Filtered additional migration noise and sensitive filenames. Small Markdown
  notebooks now appear in discovery. Re-preview sources before applying old plans.
- Added contributor guidance and CI tests for Windows and Linux.
- Protected profile updates against malformed data and stale writes. Reapplying
  imports now checks existing snapshots. Improved credential filtering, terminal
  output handling and npm documentation coverage.

## 0.3.1

Baseline for this changelog. Includes external Markdown vaults, project and global
memory, session handoffs, per-user language, catalogs and reviewed imports.
