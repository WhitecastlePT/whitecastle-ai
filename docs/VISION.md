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

## Architecture traceability matrix

The original diagram and README at `dafa12a` separate the local notebook
from planned extensions. The 0.4.0 architecture at `bc35447` adds service
designs and provider discovery. The 0.5.0 diagram shows two working adapters
and a context engine. Its solid boxes describe available operations. For
example, agents and skills are templates interpreted by an assistant.
Omission from a diagram does not retire a goal.

The matrix describes the **unreleased 0.5.0 tree**. **Implemented** means
the stated operation exists, **Partial** means only part of the goal works
and **Planned** means there is no executable implementation of that goal.
These are capability assessments, independent of release acceptance.
Milestones follow the [roadmap](../ROADMAP.md). Next and Later have no
version commitment. Unscheduled work has no assigned milestone.

| Component or goal | Evidence in 0.5.0 | Maturity | Debt or missing capability | Milestone |
| --- | --- | --- | --- | --- |
| CLI, core and dashboard | `cli.js` routes both binaries, `workspace.js` renders status details | Implemented | Routing, storage and presentation overlap | 0.6.0 separation and JSON output |
| Global identity and configuration | `setup.js` validates preferences, `cli.js` locks and saves the local profile | Implemented | Recovery from interrupted writes is manual | 0.6.0 shared storage |
| Project discovery from any directory | `projects.js` and `cli.js` resolve the deepest registered root or vault. `resume ID` works elsewhere | Partial | Outside a project automatic context is global. Explicit IDs apply only to selected commands | 0.5.0 scoped lookup, broader selection unscheduled |
| Arbitrary programming languages | `cli.js` scans filenames using `stack.json` and local overrides. Notes work without a match | Implemented | Bounded scan and incomplete mappings | Ongoing compatibility |
| Personal and project memory | `cli.js` stores separate Markdown notes and searches by line | Implemented | Linear search, limited results, plaintext storage | Later knowledge indexing |
| Markdown vault and assistant instructions | `vault.js` creates editable files, AGENTS.md and CLAUDE.md. `cli.js` reads legacy folders | Implemented | Separate path checks, possible orphan vault on interruption | 0.6.0 shared storage and recovery |
| Optional Obsidian integration | `workspace.js` dispatches a vault or note URI | Implemented | Handler success cannot verify the window or focus | 0.5.0 desktop acceptance |
| Provider-independent continuity | `workspace.js` saves and resumes reviewed summaries. `context.js` considers the latest | Partial | Explicit save required, no transcript transfer, handoff may be filtered | 0.5.0 handoffs, Later orchestration |
| Retrieval and context | `context.js` ranks by source and word overlap with a UTF-8 budget, preview and explanation | Implemented | Limited provenance, byte count cannot predict model token use | 0.6.0 source IDs, Later token budgets |
| SQLite index and semantic memory | Local line search and lexical ranking only | Planned | Rebuildable full-text index, cross-snapshot deduplication and semantic retrieval. Embeddings and graphs remain options | 0.6.0 foundations, Later knowledge |
| Document references and attachments | No reference store or per-request attachment manager | Planned | Handle changed or revoked sources, size limits, removal and consent | 0.6.0 planned |
| Modular agents and reusable skills | `catalog.json` and `vault.js` render five roles, five procedures and a manual | Partial | External assistants interpret files. Catalog IDs confer no execution rights | 0.5.0 templates, Later automation |
| Provider manager and remote access | `providers.js` and `execution.js` launch native Codex and Claude Code chat and ask | Partial | Gemini discovery only, OpenAI-compatible preference only. Cancellation and transport vary | 0.6.0 adapter contracts, Later adapters |
| Local inference | Ollama discovery and local model preference in `providers.js` | Planned | No Ollama or local model execution adapter | Later providers |
| Privacy and permissions | `projects.js`, `redaction.js`, `context.js` and `providers.js` guard paths, screen records and request consent | Partial | Heuristic filters, visible arguments on some transports, no shared action policy | 0.6.0 permissions before automation |
| Diagnostics and quotas | `diagnostics.js` probes files and supported launchers, `cli.js` checks vaults | Partial | No login, readiness or usage evidence | 0.6.0 quota interfaces, Next health checks |
| Assisted dependencies | `install.js` displays fixed recipes, requests approval and rechecks detection | Implemented | Package sources vary. Detection cannot prove successful operation | 0.5.0 manager acceptance |
| Migration from assistants and vaults | `migrate.js` discovers text, previews plans and stages isolated snapshots | Partial | No automatic conversion of proprietary stores, cross-batch conflict resolution or managed rollback | Next migration and diagnostics |
| Workflow engine | No workflow planner | Planned | Validate ordered steps and required grants before execution | Later automation |
| Multi-agent orchestrator | Manual handoffs only | Planned | Route approved steps, cancel work and trace handoffs | Later automation |
| MCP gateway | No server or tool execution | Planned | Scope GitHub, Bitbucket, Docker, database and other external tool access | Later automation |
| Plugin architecture | Built-in modules and fixed registries only | Planned | Manifest compatibility, capability grants and loading | Later automation |
| Editor extensions | Markdown works in editors. No VS Code or IntelliJ IDEA extension | Planned | Need reusable core services and scoped access | Unscheduled |
| Update manager | No update service | Planned | Verify artifacts, require approval and support recovery | Later automation |
| Cross-device knowledge | Manual copying and local registration only | Planned | Evaluate opt-in encrypted sync and conflict resolution | Later knowledge |
| Windows 11, Linux and WSL2 | Platform branches in `diagnostics.js`, `execution.js` and `workspace.js`, Windows and Ubuntu CI definitions | Implemented | Hosted runners do not cover WSL mounts or desktop behavior | 0.5.0 acceptance and ongoing compatibility |
| Self-development | `projects.js` allows source registration, `node cli.js` runs the checkout | Implemented | Private state stays external. Recovery depends on reviewed summaries and repository instructions | Ongoing, see [development](DEVELOPMENT.md) |

Use the [architecture](ARCHITECTURE.md) for module boundaries and
[security](SECURITY.md) for trust boundaries. When changing a component,
update its evidence, limitations and milestone together. Record any proposed
change to a goal explicitly for review before revising this baseline.
