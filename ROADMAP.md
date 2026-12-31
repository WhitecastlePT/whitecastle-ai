# Roadmap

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
- [ ] Verify hosted CI results on standalone Ubuntu and Windows runners.

## Next · Safe migration and diagnostics

Add optional runtime health checks with consent. Distinguish CLI availability,
authentication and model readiness. Improve GUI discovery and macOS support.
Add structured candidate classification with evidence, conflicts across batches,
post-import integrity verification and a previewable rollback that preserves
user edits. Test recovery from interruptions and concurrent writers.

## Later · Provider execution and knowledge

Implement consent-bound provider execution and cancellation following
[providers](docs/PROVIDERS.md). Add rebuildable SQLite full-text indexes,
duplicate detection across vault snapshots, relevance scoring and token budgets.
Evaluate embeddings, semantic search, knowledge graphs and opt-in encrypted
cross-device synchronization with conflict resolution. Preserve Markdown export.

## Later · Automation

Extract core services as consumers appear. Implement permission checks before
workflow execution, agent handoffs, orchestration, MCP and plugin loading.
Add verified updates with explicit approval and recovery. Each capability needs
negative permission tests and an offline path before release.
