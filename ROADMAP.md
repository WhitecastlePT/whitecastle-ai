# Roadmap

See the [vision and traceability matrix](docs/VISION.md) for component
status and goals without a scheduled release, including editor extensions.

## 0.5.0 · Provider execution and session continuity

See the [acceptance checks](docs/DEVELOPMENT.md) and
[release notes](CHANGELOG.md) for this milestone.

- [x] Add Codex and Claude Code execution, switching and reviewed handoffs.
- [x] Add scoped context ranking, preview, byte limits and consent.
- [x] Add the dashboard, assisted installation and Obsidian URI dispatch.
- [x] Validate WinGet alias discovery and dry runs on Windows 11.
- [x] Add a responsive dashboard, inspectable consent summary and Claude
  chat input over stdin on Linux and WSL2.
- [x] Verify that Windows URI dispatch focuses the registered Obsidian vault.
- [x] Verify authenticated Codex and Claude Code sessions, handoff recovery,
  refusal, one-time provider selection, redirected output and saved preference.
- [x] Check Ctrl+C in an active Claude chat and a Codex ask on Windows.
- [x] Verify WinGet installation of GitHub CLI and Obsidian on Windows.
- [x] Verify tests and package dry runs on hosted Windows and Ubuntu runners
  with Node.js 22, 24 and 26.

### Deferred acceptance checks

These checks remain open after 0.5.0. Revisit them if a regression is reported
or the relevant integration changes.

- [ ] A1. Check Obsidian cold startup and selection of the correct
  `Project.md` in two registered vaults with the same name on Windows.
  The confirmed focus check used a running instance.
- [ ] A2. Verify the Obsidian URI handler on a Linux desktop.
- [ ] A3. Exercise real package managers other than WinGet with explicit
  approval for each installation.
- [ ] A4. Verify WSL2 project registration on both the Linux filesystem and
  a mounted drive, including rejection of Windows system directories.
  The previous automated WSL2 run does not establish these manual checks.

## 0.6.0 · Planned architecture

- [ ] Describe provider capabilities and return structured results with
  status, exit code, transport and byte counts.
- [ ] Standardize cancellation across adapters with AbortSignal and
  documented behavior for interactive sessions and child processes.
- [ ] Make executable resolution data-driven. Validate launcher metadata
  and preserve the restriction on interpreting scripts.
- [ ] Share a storage abstraction for safe paths, atomic writes, locks
  and recovery across the CLI and the legacy vault entry point.
- [ ] Separate command routing from presentation. Add machine-readable
  JSON output to inspection commands with a documented schema.
- [ ] Enforce provider-independent permissions for actions and resources
  before introducing automation or plugins.
- [ ] Prepare semantic memory with stable source IDs, project scope,
  provenance, filtering and rebuildable indexes.
- [ ] Monitor provider quotas only through supported interfaces. Report
  unavailable data explicitly and keep login stores private.
- [ ] Persist document references and retrieve selected passages on demand.
  Handle missing, changed and revoked sources.
- [ ] Manage context attachments per request with size limits, preview,
  removal and explicit consent before transmission.

## 0.4.0 · Local setup and discovery

- [x] Audit the 0.3.1 CLI and document ownership and privacy boundaries.
- [x] Register the source checkout while keeping private vaults external.
- [x] Add profile setup, tool diagnostics and provider preference commands.
- [x] Filter migration candidates and add Windows and Linux CI definitions.
- [x] Run the suite on Windows and Ubuntu under WSL2 and verify first-run
  setup in a WSL2 pseudoterminal.
- [x] Review release files, profile persistence, package contents and conflicts
  when applying the same import plan again.
- [x] Complete local acceptance testing with npm link, the Full profile,
  persistent identity and language, self-registration, duplicate protection,
  vault creation, stack and provider discovery, memory and session recovery.
- [x] Release 0.4.0 after successful GitHub Actions validation.

## Next · Safe migration and diagnostics

Add optional runtime health checks with consent. Distinguish CLI availability,
authentication and model readiness. Improve GUI discovery and macOS support.
Add structured candidate classification with evidence, conflicts across batches,
post-import integrity verification and a previewable rollback that preserves
user edits. Test recovery from interruptions and concurrent writers.

## Later · Provider execution and knowledge

Add execution adapters for Gemini, Ollama, OpenAI-compatible endpoints and
local models following [providers](docs/PROVIDERS.md). Add rebuildable SQLite
full-text indexes, duplicate detection across vault snapshots and token budgets.
Evaluate embeddings, semantic search, knowledge graphs and opt-in encrypted
cross-device synchronization with conflict resolution. Preserve Markdown export.

## Later · Automation

Extract core services as consumers appear. Implement permission checks before
workflow execution, agent handoffs, orchestration, MCP and plugin loading.
Add verified updates with explicit approval and recovery. Each capability needs
negative permission tests and an offline path before release.
