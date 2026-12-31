# Architecture · 0.4.0

The npm binaries start cli.js. It resolves the physical working directory,
reads local JSON and dispatches commands. There is no daemon, network client,
plugin loader or inference runtime. The README diagram is conceptual. The
provider box currently supports discovery and preferences only.

## Current boundaries

| Responsibility | Entry point and contract |
| --- | --- |
| CLI and core | cli.js main dispatches argv, prints results and maps thrown errors to exit 1 |
| Configuration and identity | setup.js validates profile fields and collects preferences. CLI checks for stale reads under a writer lock before temporary write and rename |
| Project manager | projects.js checkProject rejects unsafe roots before init. CLI locks registry creation, calls vault.js and saves the mapping |
| Context manager | cli.js uses inside and pick to resolve the deepest registered source or matching vault, with an explicit ID override |
| Memory manager | cli.js note, notes and read provide scoped Markdown storage, resume and line search |
| Agent and skill managers | catalog.json supplies descriptions and bodies. vault.js renders read-oriented roles, manual and explicitly invoked skills |
| Provider manager | providers.js providerCommand receives arguments, a profile and a persistence callback |
| Diagnostics manager | diagnostics.js available checks tool files. report prints OS, architecture, free RAM, Node and tool evidence. doctor also validates vaults |
| Migration engine | migrate.js migrate(args, context) uses injected path and registry helpers to discover, preview or stage a reviewed import |
| Security and permissions | cli.js safe and projects.js guard paths. vault.js independently checks targets. Migration applies exclusions and limits |

The child process for vault creation runs the packaged script through the current
Node executable with an argument array. It refuses to overwrite a vault.
A crash between creation and registry save can leave an orphan or init.lock.
Inspect both locations before recovery. Never retry by deleting a vault.

## Proposed service interfaces

Extract existing behavior behind small functions when another caller needs it.
Keep terminal formatting in the CLI and pass explicit project IDs, scoped
paths and permission decisions into operations. Return structured results
or propagate errors. The following contracts are design targets only.

| Component | Contract and responsibility |
| --- | --- |
| Core | dispatch(request, services) returns a result with diagnostics |
| Configuration and identity | loadProfile(user), updatePreferences(patch) preserve unknown fields |
| Projects and context | resolveProject(path), buildContext(project, budget) isolate sources and cite provenance |
| Memory and knowledge indexer | append(scope, note), index(snapshot), search(query, scope) keep indexes rebuildable |
| Agents and skills | describe(id), render(id, context) use reviewed catalogs |
| Providers | detect(), run(request, signal) separate discovery from execution |
| Security and permissions | authorize(action, resources) returns allow, deny or request approval before effects |
| Workflow engine | plan(definition, inputs) returns validated ordered steps with required permissions |
| Orchestrator | execute(plan, grants, signal) routes approved steps and returns traceable handoffs |
| MCP gateway | listTools(server), call(tool, scopedArgs, grant) enforce server and data boundaries |
| Migration | preview(source), apply(plan), validate(batch), rollback(batch) keep originals intact |
| Plugin manager | inspect(manifest), enable(id, grants) check compatibility and requested capabilities |
| Diagnostics | inspect(environment) returns evidence with uncertainty |
| Update manager | check(version), apply(verifiedArtifact, approval) require integrity checks and recovery |

See [security](SECURITY.md), [memory](MEMORY.md), [providers](PROVIDERS.md)
and [roadmap](../ROADMAP.md) before extending these boundaries.
