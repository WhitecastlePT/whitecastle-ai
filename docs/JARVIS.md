# Replacing Jarvis with Whitecastle AI

Research and pilot plan · 2027-01-02 · Reviewed against WCAI v1.0.0 and 1.1 development at 1da86e2. The migration code is identical in those revisions.

**Decision: run a read-only inventory first. Keep Jarvis available.** The public upstream is a strong match, but the installed distribution, local customizations, active features and work policies have not been verified. This study used public documentation and synthetic files only. No private workplace content is needed to evaluate this plan.

## Vault review in 1.1 development

Version 1.0.0 lacks `migrate --vaults`. In a development checkout,
use `node cli.js migrate --vaults "$Library"` from the registered WCAI
repository only if that repository is the intended destination. For a
different project run the CLI by absolute path from that project.
Every eligible note in every detected vault under the selected folder
shares one destination. Keep the selective pilot below for mixed libraries.
After a reviewed import, `wcai migrate --topics` groups evidence by batch,
vault and topic. Rule inheritance still requires separate human review.

## What must survive

The [Fullstack Agent installer](https://github.com/jaredrhod/fullstack-agent/tree/85103081e9f6505d531b4a0f944b836f60146e3b) can reuse an existing agent and vault. The name Jarvis alone cannot identify an installation. The existing vault can remain in place. Treat three folders independently: the directory that launches the assistant, the Obsidian library and each source repository. A Claude project memory folder may add a fourth source.

| Public component | Evidence to verify locally | WCAI coverage and decision |
| --- | --- | --- |
| [Fullstack Agent](https://github.com/jaredrhod/fullstack-agent) | Identify the working directory from the existing shortcut properties without launching it. Compare observed folder markers with the public layout. | Discovery recognizes a possible parent and excludes directories containing a fullstack-agent.md marker. A folder name is a hint. Never treat installer text as personal policy. |
| [AI Memory Vault](https://github.com/jaredrhod/ai-memory-vault/tree/2bea33d6f762f6c4e6b05e12bab0709333f00716) | Check the active boot file, vault map, current priorities, folder indexes and journal format. | The CLI can preview selected Markdown. Live use of an arbitrary library, rule inheritance and automatic index maintenance are missing. Preserve the existing library as the authoritative copy during the pilot. |
| [Backtalk](https://github.com/jaredrhod/backtalk/tree/f8934441ca514a5e8ff50c8897b1769f5bf28e1c) | Determine whether voice is required for daily work. Speech processing can be local while the agent uses Claude Code. | No equivalent voice interface. Never copy credentials, audio or voice settings as project rules. |
| [AI Visualizer](https://github.com/jaredrhod/ai-visualizer/tree/4dc6a6a0be965b39d685fd1df7320273c38e12da) | Identify any dependency on the visual status display or local event bridge. | The CLI dashboard does not replace the live visualizer. Keep separate if required. |
| [Barehands](https://github.com/jaredrhod/barehands/tree/202e1f71d79a880238eaa82f9f6e205873b92c35) | Check whether any board data or camera interaction is operationally necessary. | No equivalent gesture interface. Keep board state separate. Do not start a camera or a local service during inventory. |

The [memory project license](https://github.com/jaredrhod/ai-memory-vault/blob/2bea33d6f762f6c4e6b05e12bab0709333f00716/LICENSE) identifies CC BY-SA 4.0. This plan uses original examples. Keep upstream templates, independently authored user material and company-owned instructions distinguishable. Verify rights before redistributing any of them.

## Source and destination map

| Source to inspect by hand | Interpretation | Proposed handling |
| --- | --- | --- |
| Active [CLAUDE.md](https://github.com/jaredrhod/ai-memory-vault/blob/2bea33d6f762f6c4e6b05e12bab0709333f00716/templates/CLAUDE.md) | Identity, startup and durable constraints may share one file. | Split into individual preferences and rules. Each scope requires confirmation. Do not execute startup actions. |
| Vault [VAULT-INDEX.md](https://github.com/jaredrhod/ai-memory-vault/blob/2bea33d6f762f6c4e6b05e12bab0709333f00716/templates/VAULT-INDEX.md) | May mix sensitive biography, people, project maps, conventions and operating rules. | Review privately by section. Never put the entire index in one project's context. WCAI currently labels it as a note. |
| Native [MEMORY.md](https://github.com/jaredrhod/ai-memory-vault/blob/2bea33d6f762f6c4e6b05e12bab0709333f00716/templates/MEMORY.md) | May point back to the vault or contain additional local facts. | Confirm any target independently. Do not follow links automatically or scan the whole provider profile. |
| Project and module instructions | Active project conventions may override a general preference. Native clients can also load files independently. | Inventory repository files separately. Preserve their original location. Check for duplicate or incompatible instructions before any transfer. |
| [Daily note format](https://github.com/jaredrhod/ai-memory-vault/blob/2bea33d6f762f6c4e6b05e12bab0709333f00716/templates/DAILY-NOTE.md), project indexes and priorities | A single day can span several projects. A heading or narrative can contain tasks and decisions without WCAI markers. | Review by project and date. Extract approved facts with provenance. Preserve the distinction between historical, open, superseded and completed work. |
| Skills, scripts, hooks, scheduled jobs and plugins | May change files or contact external systems. | Record purpose, trigger, permissions and owner. No execution, enabling, installation or inheritance. Reimplement only separately approved behavior. |
| Obsidian properties, aliases, links, embeds and attachments | Paths and graph relationships matter even when the Markdown survives. | Keep paths and assets intact. Verify sample links and ambiguous names before relying on any adapter. Hash-named snapshots do not recreate a working Obsidian graph. |

## Windows pilot on the work computer

Use only authorized local sources. The paths below are fictitious. Keep paths, plans, raw output, private notes and company-specific rules on the work computer. Do not run these commands against a home directory or the whole corporate library. Verify the destination is private and not synchronized to a personal account.

1. Check the installed version and registered projects. Read the help. No provider is needed.

```powershell
wcai --version
wcai projects
wcai migrate --help
```

2. Identify the actual working folder and one approved project subtree. Discovery can expose filenames. Use specific roots. Skip a root if it contains unrelated confidential material.

```powershell
$AgentHome = 'D:\Example\Agent'
$ProjectNotes = 'D:\Example\Vault\Projects\Alpha'
wcai migrate --root "$AgentHome"
wcai migrate --root "$ProjectNotes"
```

3. In an already registered project, confirm the destination. If none exists, first register a separate empty test folder with a new ID using `wcai init piloto`. Registration creates local state. Do not register the original vault as source code. Preview only an approved file or narrowly scoped folder.

```powershell
wcai status
wcai migrate --source "$ProjectNotes"
```

For an approved boot file, use `wcai migrate --source (Join-Path $AgentHome 'CLAUDE.md')` separately. Skip it if it mixes personal and corporate information. Review the vault index locally without importing it. Stop at preview. A preview reads eligible contents to screen and hash them. It prints names and counts, never a semantic rule analysis. No plan grants authority to execute instructions.

4. Record only counts and categories for discussion. A skipped item needs local review. A discovery hit does not establish that the file is active. Split large folders and record omissions. Limits include 200,000 bytes per file, 5,000 files and 64,000,000 bytes per plan. Hidden directories, credentials, links and generated files can be excluded. Discovery has depth and entry limits. Keep an independent backup.

| Anonymous check | Outcome to record locally |
| --- | --- |
| Working folder, separate vault, project-level instructions | present / absent / unknown |
| Personal and project content mixed in one note | yes / no / unknown |
| Required features | text / voice / display / board / other |
| Single-project preview | eligible count / unique count / skipped count / incomplete scan |
| Rule categories | examples written from scratch using invented names |

## Rule inheritance design for review

This section is proposed behavior. The current CLI supports neither an approved rule registry nor enforcement across providers.

1. Collect candidate clauses only from explicitly selected sources. Store scope, source-relative path, line range, content digest, rationale, review status and revision locally. Keep raw imports outside retrieval. A name match or model suggestion never activates a clause.
2. Keep mandatory organization, platform and repository restrictions intact. A narrower scope can refine a compatible preference. A conflict with a mandatory constraint blocks the affected action. Conflicts of unknown authority remain unresolved until the owner decides. Deny by default for tool permissions.
3. Review each candidate as accept, edit, reject or defer. Compare changed source versions and require renewed approval for affected rules. Preserve a revision history and support revocation. A rule must never authorize its own export or a new tool.
4. Resolve the active project and module from a verified registered path. Show the effective rules, their sources, omissions, unresolved conflicts and destination. Require per-invocation permission for sharing. A provider prompt is guidance. Enforce sensitive operations in WCAI or the native tool where possible, and report unsupported enforcement.
5. Keep Obsidian as the single source of truth during the trial. A future adapter should be read-only, scoped to approved folders and able to rebuild a local index. Avoid automatic write-back, recursive following of links and permanent grants.

Example: a work policy requires review before dependency changes. A module note suggests automatic installation. The installation stays blocked. A preference for Portuguese explanations and a project requirement for English code can coexist because they apply to different outputs.

## Independent retirement criteria

Run on a disposable copy with invented data first. Use one real low-risk project only after local authorization. Evaluate WCAI without the original assistant's boot files being auto-loaded, then compare against the original baseline. Otherwise Claude can make missing WCAI rules appear to work.

| Test | Required outcome |
| --- | --- |
| Two projects with a shared module name | No cross-project rule, private note or link target is exposed. |
| Common rule plus project exception | Explain the effective rule and cite both origins. Preserve mandatory restrictions. |
| Changed, malicious or revoked rule | No stale approval, action, outbound request or silent activation. |
| Old decision contradicted by a newer note | Surface disagreement and provenance. Do not silently use the newest edit. |
| Resume with two authorized providers | Same approved rule selection, correct project handoff and explicit consent. Verify the actual outputs with an agreed task. |
| Offline, cancel and retry | Source hashes unchanged. No required service contacted. No lost work or duplicate active rules. |
| Required optional features and rollback | Every essential function has an accepted replacement. Original shortcuts, configuration and vault remain usable. |

**Retirement decision:** keep both environments until the inventory is reconciled, essential scenarios pass independently and the operator approves switching. If any gate fails, stop the pilot and return to the original working directory and vault. A preview-only pilot requires no rollback of the source library.

## Reproducible local evidence

Run `node --test --test-name-pattern=Jarvis migrate.test.js`. The disposable fixture separates a renamed agent, a two-project vault, native memory and repository rules. It verifies installer exclusion, a template false positive in a broad preview, index classification, attachment omission, source preservation and the absence of an Imports directory. It does not assert that a real workplace installation has that layout.
