# Roadmap

**Whitecastle AI 1.0.0** documents setup, maintenance and selective manual recovery across environments.

| Version | What a user can demonstrate | Status |
| --- | --- | --- |
| 0.5.0 | Start an assistant, review context and resume work with another provider | Released |
| 0.6.0 | Set up a new computer and install only the tools selected for it | Released |
| 0.7.0 | Update WCAI and supported tools, recover from failure and reuse preferences on a second computer | Released |
| 0.8.0 | Retrieve relevant sources and use a local model or another provider | Released |
| 0.9.0 | Run a workflow with scoped permissions and inspect each action | Released |
| 1.0.0 | Reproduce and recover the environment across supported platforms | Released with deferred checks |
| 1.1.0 | Trace a daily review to dated project evidence and review imported Obsidian notes by topic | In development |

Future versions are planning targets without delivery dates. The
[architecture matrix](docs/VISION.md) records the current evidence and
remaining work for all 27 goals. The [installation guide](docs/INSTALL.md)
describes the commands available today.

## 0.6.0 · Set up a new computer

WCAI starts from a source copy with `.\start.cmd` or
`bash ./start.sh` and explains how to recover a missing runtime.
It previews the saved selection during interactive
setup and with `wcai install --profile --dry-run`. The examples below
describe the target behavior. Version checks run separately from setup.
`wcai install --profile --apply` requests terminal approval before starting
any manager. Detected tools are skipped. There is no upgrade service.

| Example on the same empty machine | Expected plan after the runtime is ready |
| --- | --- |
| Minimal with no integrations | No optional installs. The notebook works offline. |
| Developer defaults | Check npm and plan missing Git, GitHub CLI, Codex and Docker. |
| Researcher defaults | Plan missing Obsidian, Python and Ollama. |
| Full with Docker deselected | Check the remaining integrations. Exclude Docker from the plan. |
| Custom with Git only | Plan Git alone. If Git is compatible, make no changes. |

These examples assume supported package sources. Installing Ollama prepares
the tool. Local model execution belongs to 0.8.0.

### Release acceptance

- [x] Start guided setup from a source copy on Windows 11, Linux and WSL2
  with Node.js 22+ and no global install. Provide recovery instructions
  for missing or incompatible Node.js and keep npm optional.
- **Skipped by release decision.** Download and first installation on clean
  Windows 11, Linux and WSL2 machines remain unverified. Revisit for 1.0.0.
- [x] Save the user's language, profile and edited selections. Preview the
  selected integrations during first-run setup and on demand. Cover all
  five profiles, including overrides and empty selections, in isolated tests.
- [x] Check the running Node.js requirement and offer terminal-approved
  version checks for supported tools with `wcai doctor --versions`.
- [x] Show required managers separately from selected tools. Flag missing
  managers and unsupported launchers. Compare Python against the Python 3
  target and named tools against explicit minimums. Preserve unknown results.
- [x] Preview fixed recipes and manager paths. Apply only the approved plan,
  recheck launchers and demonstrate safe retries using synthetic managers.
- [x] Check package listings for missing selections with separate consent
  using `wcai install --profile --check-sources`. Distinguish cached APT
  evidence from a live download and preserve unknown results.
- [x] Validate source queries, installation and retry on an existing
  Windows 11 installation. The Full profile found four
  missing packages. Source checks succeeded and npm installed Gemini CLI.
  WinGet installed Ollama, Docker Desktop and Python 3.13. After launcher
  discovery fixes, repeating apply exited successfully with no changes.
  A first pass on a clean machine remains unverified.
- [x] Distinguish file presence, a supported launcher and a successful
  CLI version response. Report unchecked authentication, models and daemon
  status. Keep discovery passive and ask before version checks.
- [x] Check the local Docker engine and Ollama API, and confirm Codex
  and Claude sign-in through their native status commands. No model was
  downloaded or queried.
- [x] Exercise project registration, a note and a reviewed handoff in an
  isolated home. Repeat minimal setup and verify the profile is unchanged.

### Engineering work behind setup

- [x] Make launcher metadata data-driven and validate it without evaluating
  arbitrary scripts. Describe provider capabilities and return structured
  status, exit code, transport and byte counts.
- [x] Standardize provider cancellation with AbortSignal and document interactive
  terminal and child-process behavior.
- [x] Share safe paths, atomic writes, locks and staged creation between the
  CLI and legacy vault entry point. Recover interrupted project registration.
  Separate provider inspection from presentation and document the
  [JSON schema](docs/PROVIDERS.md) for list, detect and status.
- [x] Check permissions by action and resource across providers. Test denial
  and cancellation before allowing changes or data transfer.

## 0.7.0 · Maintain and reproduce the environment

- [x] Compare the running WCAI version to the latest stable GitHub release
  with `wcai update --check`. Require terminal consent for each lookup.
- [x] Compare installed and candidate package versions or revisions for a
  named tool or saved integrations. Report known compatibility evidence
  and manual review cases. Skip missing tools and unrelated packages.
- [x] Preview sources, versions, potential impact and manual recovery options
  with `wcai update --preview [tool|--profile]` in a single approved lookup.
- [x] Require separate approval and verify supplied npm archives before
  applying changes. Refuse an invalid artifact.
- [x] Exercise WCAI and Codex upgrades, refusals, interrupted WCAI recovery,
  project continuity and repeat checks with synthetic npm installations.
- [x] Transfer selected preferences between isolated homes and preview the
  destination plan. Keep local identity and provider selection.

Manual acceptance with real installations and separate machines

- [x] Upgrade WCAI 0.5.0 to 0.6.0 and Codex 0.179.0 to 0.180.0 in
  an isolated global npm prefix on Windows. Verify refusal, versions
  and access to an existing project.
- [x] Interrupt the WCAI updater after journal creation, restore the prior
  version and compare the profile, project registry and vault contents.
  See [acceptance evidence and limits](docs/DEVELOPMENT.md).
- [x] Transfer a Windows export to a separate Ubuntu WSL2 profile.
- [ ] Deferred acceptance. Repeat transfer on a second physical computer.
  Exclude credentials, transcripts, vault contents and machine-specific
  paths. Resolve local prerequisites again and preview the new plan.
- [x] Repeat the update checks for the two tested packages and confirm no
  pending upgrade against the reviewed archives and public sources.

## 0.8.0 · Knowledge and local models

- [x] Provide a local conversation prompt with project selection, daily
  review, topic recall and an explicit transition to native provider chat.

- [x] Offer an explicit local daily brief across registered project vaults.
- [x] Include optional read-only Git change counts in the daily brief.
- [x] Compare saved handoffs with HEAD and draft a local summary for review.
- [x] Recall decisions, tasks and session evidence by topic across explicitly
  selected vaults. Keep links within a project and cite the source lines.

- [x] Rebuild a project-scoped SQLite full-text index from Markdown. Preserve
  stable source IDs, provenance, filtering and cross-snapshot deduplication.
  Export matched passages as Markdown.
- [x] Compare lexical search, local co-occurrence embeddings and one-hop
  links on synthetic notes. Keep FTS5 as the default. See the
  [retrieval evaluation](docs/DEVELOPMENT.md) for limitations.
- [x] Retrieve Markdown and text passages from project references or
  per-request attachments. Require preview and consent. Support removal,
  changed and revoked sources, a byte limit and a conservative token estimate.
- [x] Support installed local GGUF models through Ollama inventory, ask and chat.
- [x] Add adapters for Gemini and OpenAI-compatible Chat Completions endpoints.
- [x] Add an approved model download with duplicate detection and verification.
- [x] Demonstrate a real model download and network-disconnected inference.
  See the [isolated acceptance evidence](docs/DEVELOPMENT.md).
- [x] Add Google Antigravity CLI as a separate provider for personal accounts.
- [x] Validate a signed-in Antigravity request. Gemini CLI returned code 41
  and consumer Google sign-in has been retired. Keep Gemini available
  for supported configurations.
- [x] Review quota support. Leave account usage unknown without a verified
  interface and keep login stores private.

## 0.9.0 · Automation under user control

- [x] Validate an ordered local workflow and require every grant before
  execution. Support brief, git and recall without a model or network.
- [x] Coordinate catalog roles through sequential local Ollama requests.
  Review each transfer, identify each actor and test cancellation.
- [x] Gate a single bundled MCP Git status call and review its aggregate
  result before the first local agent request.
- [x] Load API 1 declarative plugins. Share local workflow execution,
  validate manifests and test denial of brief, recall and Git access.

## 1.0.0 · Reproducible personal environment

See the [acceptance review](docs/DEVELOPMENT.md) for evidence and limits.
The fresh-account and second-computer trials are deferred. The unchecked
items below track what has yet to be demonstrated.

- [x] Rehearse selective manual transfer between disposable profiles,
  including legacy folders, a conflicting edit and simulated provider change.
- [x] Exercise first launch, mixed installed and missing tools, approved
  installation, version checks and interrupted upgrade recovery in one
  disposable profile with synthetic npm. Verify the saved session survives.

- [ ] Demonstrate setup, approved updates and recovery on Windows 11, Linux
  and WSL2 using documented, stable interfaces and a fresh user account.
- [ ] Restore backed-up Markdown and preferences on a second computer,
  register local paths and resume a reviewed project with another provider.
  Verify offline access and separation of personal and project memory.
- [x] Publish installation, upgrade, compatibility and recovery instructions
  that cover earlier vaults and interrupted operations.

## After 1.0.0

The source checkout includes an offline map of all 27 goals in
`docs/architecture-1.0.html` and an eleven-ecosystem comparison in
`docs/ECOSYSTEMS.md`. These research files are separate from the npm package.

### 1.1.0 · Daily review

- [x] Cite local project files, line numbers and edit times, distinguish
  open tasks from recent edits and report incomplete coverage.
- [x] Keep Git opt-in, distinguish handoff freshness from working tree
  state and support Portuguese and English pending-work questions.

Proposed follow-ups with no release dates or approved integrations:

The Jarvis replacement study in `docs/JARVIS.md` is available in the
source checkout. Validate an authorized, read-only inventory before
choosing a milestone for rule inheritance. Keep personal notes separate
and preserve the existing Obsidian library until independent parity tests pass.

1. **1.2 candidate.** Offer selected project evidence to one workflow role
   with an exact preview and per-request consent. Preserve project isolation.
2. **Research.** Measure multilingual retrieval on synthetic projects
   before considering an optional local semantic index.

## Work without a release target

- Improve project selection by ID, GUI discovery and macOS support.
- Extend migration with structured evidence, conflict handling across batches,
  integrity checks and previewable rollback that preserves user edits. Test
  concurrent writers and interruptions.
- Evaluate VS Code and IntelliJ IDEA extensions and opt-in encrypted sync
  with conflict resolution. Manual portability remains the 1.0.0 goal.

## How to verify progress

For each milestone, demonstrate the user outcome, record platform coverage
and outstanding limitations, then update the matrix and architecture diagram
against the working code. Follow the [development guide](docs/DEVELOPMENT.md)
and [security boundaries](docs/SECURITY.md). Use isolated synthetic tools in
automated tests. Real installations and provider requests need explicit approval.

## Release history

### 0.5.0 · Provider execution and session continuity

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

#### Deferred acceptance checks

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

### 0.4.0 · Local setup and discovery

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
