# Whitecastle AI vision

Whitecastle AI is a local-first, provider-agnostic, extensible personal AI
ecosystem. A person should be able to enter a project, recover decisions
and continue work with a different assistant while retaining control of
their knowledge, tools and permissions. Developing WCAI through its own
CLI is a first-class use case.

## Architectural commitments

- Keep one persistent identity per OS user. Resolve project scope from the
  working directory and allow deliberate access by project ID from elsewhere.
  A project in any programming language must work without stack detection.
- Keep personal memory separate from project memory. Preserve human-readable
  Markdown, older vaults and offline access without Obsidian or a model.
  Semantic retrieval must respect source scope and support rebuilding from
  the originals. Migration must preserve sources and isolate untrusted data.
- Carry reviewed work between local and remote providers independently of
  their conversation IDs. Keep authentication and native permissions intact.
  Make the destination and selected data visible before each transfer.
- Keep roles and skills reusable. Require scoped permissions before workflows,
  multi-agent orchestration, MCP calls or plugins can act. Keep dependency
  management optional and subject to approval.
- Support Windows 11, Linux and WSL2. Keep the CLI usable independently of
  editor integrations. Apply the same privacy rules when WCAI develops itself.

## From a new computer to a working project

A person should be able to choose a language and tools, review changes,
start a project and later restore that environment on another computer.
A minimal installation must keep working without an AI account.

| User decision | What works in 1.0.0 | Planned outcome |
| --- | --- | --- |
| What should I install? | Profile plans include missing selections and show required managers. | Expand verification for additional managers. |
| Can I start working? | Approved checks distinguish CLI response from unchecked service or login status. | Verify model readiness as adapters become available. |
| What needs updating? | Approved checks compare manager records. Verified local archives support WCAI and Codex upgrades. | Evaluate other managers separately. |
| What moves to a second computer? | Language and integration choices are portable. Project paths remain local. | 1.0.0 demonstrates recovery of a backed-up project and handoff. |

**0.6.0.** Source launchers check Node.js before
loading the CLI and provide recovery instructions. The local notebook
works without npm. Interactive setup and
`wcai install --profile --dry-run` now preview only saved integrations.
The preview in `install.js` checks for local files and supported launchers.
`wcai install --profile --apply` requests approval for a fresh plan and
skips detected tools on retry. Separately, `versions.js` checks Node.js,
the Python 3 target and user-specified minimums. Other tools can still
have unknown compatibility. A CLI version response is separate from
sign-in, service and model readiness. Approved profile source checks
look for package metadata. Clean-machine testing was skipped. An
installation decision never authorizes a model request or sharing context.

WCAI also validates packaged launcher metadata, reports
provider capabilities, checks permissions per action and resource and
supports cancellation through AbortSignal. Both CLI entry points use
shared storage and staged vault creation. Interrupted registration can
resume against a matching directory.

## Architecture traceability matrix

Version 0.8.0 implements the full-text portion of SQLite
indexing in `project-index.js`. The [offline evaluation](DEVELOPMENT.md)
compares direct links and co-occurrence embeddings. Semantic retrieval
remains experimental and does not feed provider context.
The daily brief and topic recall now support local review across projects.

In 1.1 development, vault migration reuses project snapshots and topic
recall. Only explicit `migrate --topics` groups imported vault notes by
topic. This extends migration without granting imported rules authority.

Recall groups evidence by project and cites decisions, tasks and sessions.
It uses lexical matches and explicit shared labels inside each vault.
Explicit Markdown and text excerpts now pass through a separate review
and consent step for each invocation. Other document formats are outside
the current implementation.
Whitecastle AI 1.0.0
implements ordered local steps and reviewed sequential Ollama role
handoffs in `workflow.js`. Scoped MCP access covers one bundled Git status
tool. API 1 plugins compose built-in local steps from JSON manifests.
Executable extensions and third-party MCP servers remain outside this scope.

Version 0.7.0 adds approved checks for the latest stable WCAI release
and for package updates to selected tools. Previews show potential impact
and manual recovery guidance. The CLI supports verified archives for global
npm installations of WCAI and Codex, explicit WCAI recovery and selected
preference transfer. Other package managers still require manual upgrades.

The original diagram and README at `dafa12a` separate the local notebook
from planned extensions. The 0.4.0 architecture at `bc35447` adds service
designs and provider discovery. The 0.5.0 diagram shows two working adapters
and a context engine. Its solid boxes describe available operations. For
example, agents and skills are templates interpreted by an assistant.
Omission from a diagram does not retire a goal.

The matrix describes **1.0.0**. **Implemented** means
the stated operation exists, **Partial** means only part of the goal works
and **Planned** means there is no executable implementation of that goal.
These are capability assessments, independent of release acceptance.
The 27 goals comprise 13 implemented, 13 partial and 1 planned component.
These counts describe capabilities of different sizes. They do not measure
the fraction of engineering work completed.

The last column maps remaining work to the [roadmap](../ROADMAP.md).
Version numbers are planning targets. A1 to A4 refer to deferred checks
under the 0.5.0 release history. Unscheduled goals remain in scope without
a target release.

| Component or goal | Evidence in 1.0.0 | Maturity | Debt or missing capability | Target or follow-up |
| --- | --- | --- | --- | --- |
| CLI, core and dashboard | `cli.js` routes both binaries, `workspace.js` renders status details | Implemented | JSON inspection covers providers only | Extend as consumers require |
| Global identity and configuration | `setup.js` validates preferences, `cli.js` locks and saves the local profile | Implemented | Only language and integrations are portable | 1.0.0 cross-device acceptance |
| Project discovery from any directory | `projects.js` and `cli.js` resolve the deepest registered root or vault. `resume ID` works elsewhere | Partial | Outside a project automatic context is global. Explicit IDs apply only to selected commands | Ongoing scoped lookup, broader selection unscheduled |
| Arbitrary programming languages | `cli.js` scans filenames using `stack.json` and local overrides. Notes work without a match | Implemented | Bounded scan and incomplete mappings | Ongoing compatibility |
| Personal and project memory | `cli.js` stores separate Markdown notes and searches by line | Implemented | Linear search, limited results, plaintext storage | 1.0.0 offline recovery |
| Markdown vault and assistant instructions | `vault-core.js` creates editable files, AGENTS.md and CLAUDE.md. `cli.js` reads legacy folders | Implemented | Stale locks require review | 1.0.0 restore |
| Optional Obsidian integration | `workspace.js` dispatches a vault or note URI | Implemented | Handler success cannot verify the window or focus | Deferred checks A1 and A2 |
| Provider-independent continuity | `workspace.js` saves and resumes reviewed summaries. `context.js` considers the latest | Partial | Explicit save required, no transcript transfer, handoff may be filtered | 1.0.0 cross-provider recovery |
| Retrieval and context | `context.js` ranks by source and word overlap with a UTF-8 budget, preview and explanation | Implemented | Limited provenance, byte count cannot predict model token use | 0.8.0 provenance and token budgets |
| SQLite index and semantic memory | `project-index.js` rebuilds FTS5 with snapshot deduplication. `recall.js` groups direct and linked evidence | Partial | Semantic retrieval remains experimental | Evaluate on broader multilingual data |
| Document references and attachments | `documents.js` verifies selected passages, freshness and revocation before approved use | Implemented | Markdown and text only. Token budget is an estimate | Preserve scope and consent |
| Modular agents and reusable skills | `catalog.json` and `vault-core.js` render five roles, five procedures and a manual. `workflow.js` runs roles through Ollama | Partial | External assistants interpret skill files. Catalog IDs confer no execution rights | Extend role portability |
| Provider manager and remote access | Native Codex, Claude, Gemini and Antigravity adapters plus compatible Chat Completions | Partial | Google sign-in depends on product and account. API compatibility limited to text | Extend live acceptance |
| Local inference | `ollama.js` supports installed GGUF models, approved downloads, ask and chat | Implemented | Requires a trusted local service and compatible model | Maintain offline acceptance |
| Privacy and permissions | `projects.js`, `redaction.js`, `context.js` and `providers.js` guard paths, screen records and request consent | Partial | Heuristic filters, visible arguments on some transports, limited tool scope | Review future capabilities |
| Diagnostics and quotas | Launcher, vault and approved version checks plus native Antigravity usage | Partial | Other account quotas unknown | Only use supported interfaces |
| Assisted dependencies | `install.js` previews profile recipes, requests approval and rechecks detection | Implemented | Existing tools are skipped. Sources vary | Deferred check A3 |
| Migration from assistants and vaults | `migrate.js` discovers text, previews plans and stages isolated snapshots | Partial | No automatic conversion of proprietary stores, cross-batch conflict resolution or managed rollback | Unscheduled migration improvements |
| Workflow engine | workflow.js validates ordered local steps and grants | Implemented | Fixed read-only operations | Recovery testing |
| Multi-agent orchestrator | Sequential Ollama roles with reviewed transfers and cancellation | Partial | Local model only | Provider portability |
| MCP gateway | mcp.js and mcp-server.js implement a single approved Git status call | Partial | Bundled tool only | Evaluate external tool permissions |
| Plugin architecture | workflow.js validates API 1 JSON manifests and grants | Partial | Declarative local steps only | Maintain API compatibility |
| Editor extensions | Markdown works in editors. No VS Code or IntelliJ IDEA extension | Planned | Need reusable core services and scoped access | Unscheduled |
| Update manager | `updates.js` and `tool-updates.js` compare versions. `upgrade.js` verifies supplied archives and supports WCAI recovery | Partial | Global npm upgrades only for WCAI and Codex. Manual tool recovery | 1.0.0 recovery validation |
| Cross-device knowledge | `preferences.js` transfers language and integration choices | Partial | Manual copying and local registration. Independent hardware validation pending | 1.0.0 manual restore, automatic sync unscheduled |
| Windows 11, Linux and WSL2 | Platform branches in `diagnostics.js`, `execution.js` and `workspace.js`, Windows and Ubuntu CI definitions | Implemented | Hosted runners do not cover WSL mounts or desktop behavior | 1.0.0 clean setup and recovery, deferred check A4 |
| Self-development | `projects.js` allows source registration, `node cli.js` runs the checkout | Implemented | Private state stays external. Recovery depends on reviewed summaries and repository instructions | Ongoing, see [development](DEVELOPMENT.md) |

### Recovery assessment against 0.9.0

The table below records the starting point. The [1.0.0 acceptance
review](DEVELOPMENT.md) records the subsequent cross-profile and
maintenance rehearsals and the remaining physical-device checks.

The [1.0.0 milestone](../ROADMAP.md) covers reproducible setup and manual
recovery. The matrix includes longer-term goals. Editor extensions, automatic
sync, macOS acceptance and general third-party MCP access have no 1.0.0 gate.

| Priority | Evidence at 9c9fa34 | Remaining acceptance work |
| --- | --- | --- |
| 1. Restore knowledge | On Windows, three disposable profiles reproduced the existing-vault refusal and a successful selective restore. Registering a fresh local root first, then copying individual synthetic Markdown files into Notes and Sessions without replacement, restored offline search and session resume. The source personal marker was absent. | Rehearse on a second computer with reviewed backups, portable preferences and a different provider. Check personal memory independently, legacy folders, conflicts and interrupted copies. |
| 2. Reproduce the environment | Launchers, profile plans, tool detection and verified archive recovery have separate tests. Windows and Ubuntu CI cover Node 22, 24 and 26. | Record the complete setup, approved update and recovery sequence per target platform. Record fresh-account checks as deferred where skipped. Hosted Ubuntu does not cover WSL2. |
| 3. Publish recovery guidance | The installation guide covers source launch and interrupted WCAI upgrades. | Document the verified transfer order, backup boundaries, compatibility and safe recovery from partial operations. |

`vault-core.js` deliberately refuses an existing destination except when
resuming its own interrupted registration. Preserve that safeguard. The
selective restore exercise did not validate whole-vault replacement,
document references, custom instructions, credentials or automatic migration.

Use the [architecture](ARCHITECTURE.md) for module boundaries and
[security](SECURITY.md) for trust boundaries. When changing a component,
update its evidence, limitations and milestone together. Record any proposed
change to a goal explicitly for review before revising this baseline.
