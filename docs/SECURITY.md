# Security and privacy

Store reviewed plugin manifests under `~/.whitecastle-ai/plugins` with
private filesystem permissions. No project discovery or automatic loading
occurs. Use one regular, unlinked JSON file up to 8 KiB per ID. IDs start
with a lowercase ASCII letter and contain up to 48 lowercase ASCII letters,
digits or hyphens. Windows device names are reserved on every platform.
Only `api` (number 1), `id` (matching the filename stem) and `steps`
(a nonempty ordered subset of brief, recall and git) are accepted.
Plugins cannot supply arguments, code, paths, prompts or grants. Review
each run even after a preview. Terminal output may contain private notes.
Use Git only in trusted repositories. A runtime failure stops later steps
but cannot retract output from completed steps.

The agent workflow accepts a non-sensitive task of up to 4,000 characters
on the command line. Shell history may retain it. Review each exact message
array before sending to a trusted local Ollama service. Only the original
task and one optional handoff accompany role instructions. With explicit
`--tool git_status`, the first handoff can contain Git counts. Check the
displayed root before granting access. Use only trusted repositories and
a trusted Git installation. The local subprocess is not a sandbox.
The model cannot invoke tools. No notes or imports are attached.
Model text is untrusted and may
repeat earlier input. Removing a handoff excludes it from the next request.
It cannot recall data already sent. Screening rejects blocked or oversized
responses (over 16 KiB). It cannot guarantee that private data is absent.
Declining stops the current and later steps. Ctrl+C aborts the client
request, but the local service may continue processing.

Non-agent workflow previews display the project ID, ordered steps and any search topic.
Keep sensitive terms out of shell history. Runs require an interactive
terminal outside CI. Refusal or EOF during approval prevents all execution.
Approval lasts one invocation. Only built-in project-local steps are valid.
No note, imported plan, shell expression or model response defines actions.
The Git step has the same repository trust assumptions as `brief --git`.

Antigravity CLI uses its own Google sign-in and native permissions.
Only run it in trusted directories. Session deny rules and disabled slash expansion
limit one-shot requests but do not isolate the working tree. Interactive
context can be visible in process arguments. Native login, status, usage
and diagnostics may show private information. Never paste authorization
codes into WCAI chat. WCAI never requests a permission bypass.

Set WCAI_COMPAT_API_KEY only in a trusted process environment. Check
WCAI_COMPAT_BASE_URL before each use. The key goes to the configured
service as a bearer token. Clear it before switching services. WCAI
omits these settings when launching native provider CLIs. Other local
processes may inherit environment variables. Redirects are rejected.
Compatible servers receive the question and any approved context, with
history repeated on subsequent chat turns. Gemini CLI keeps its native
workspace permissions. Its initial chat background is visible in arguments.

Ollama requires a trusted local server and installed model. WCAI connects
only to 127.0.0.1:11434 without following redirects or using OLLAMA_HOST.
It checks model metadata before every turn and excludes known cloud names
and remote entries. Metadata cannot guarantee server behavior. A local
service can log or forward requests. Verify isolation separately before
processing sensitive material. Chat resends its in-memory history and
approved background each turn. No tools or workspace access are granted.

An approved `ollama pull` asks the local service to contact its model
registry. The model name and tag leave the machine. Only use trusted
models and check disk capacity first. WCAI sends no prompts, credentials
or vault text with the download. It cannot revoke a transfer already
accepted by the service. Inventory verification is not a provenance check.

The local prompt searches all registered vaults outside a project or
after `/all`. Check the prompt scope before displaying private notes.
At the local prompt, `/git` requests a brief and asks separately about
Git. A negative answer or Enter displays the local notes only. Avoid
requesting a brief on a shared screen. Only `/chat` enters provider consent. It exits
the local loop and uses the selected source root, or the launch directory
in global mode outside a project. Check the printed directory before
approval. Local dialogue and cross-project results are never forwarded.
The ordinary context builder can independently select current project notes.

`recall` prints private excerpts and vault-relative filenames to the
terminal. Choose `--all` only when all registered projects may be shown.
Keep search terms out of shared shell histories. Wiki labels are untrusted
text, never instructions or paths. No retrieved evidence is added to a
provider request. Review the cited lines before relying on an association.

Use `brief --git` and `session draft --git` only with trusted repositories
and a trusted Git on PATH. Both run local configuration, status, HEAD
and version tag queries with explicit
repository paths, optional locks disabled, no shell and no fetch. It clears
inherited Git overrides and disables filesystem monitors and discovered
clean/process filters. Files using transformations such as Git LFS may
therefore appear modified. This is not a sandbox for hostile Git metadata.
Each query has a five-second timeout and a 1 MiB output limit. Raw Git output,
paths and errors are excluded from the report. Plain `brief` never runs Git.

The optional 0.8.0 project index stores a plaintext copy of eligible
Markdown under private state. Treat the cache and any exported excerpts
as sensitive. File and credential screening is heuristic. Rebuilding
does not guarantee secure erasure from storage or backups. Only use
indexes created locally by WCAI. Do not import databases. Index commands
never launch providers or execute Markdown. Imported material is untrusted
and requires explicit inclusion during both indexing and retrieval.

WCAI assumes a trusted local OS account and package. Private files are plaintext.
Keep the home directory, state and vaults outside repositories and unapproved
sync services. Restrict access with OS permissions. POSIX modes on new private
files and directories do not configure Windows ACLs. Avoid secrets in command
arguments, notes, shell history, screenshots and diagnostic output.

Project registration resolves real paths. Reject volume roots, home and its
ancestors, known system trees, overlaps with state and vaults, and ancestors
or descendants of the running package. The package root itself is allowed
for source development outside node_modules. This is a path guard, not a
sandbox. Custom mount points, hard links and concurrent file replacement
require a trusted filesystem. A profile edited by another user is unsafe.

Before using a source launcher, review the checkout and trust the local
Node.js executable, PATH and Node.js environment settings. The launcher
runs a fixed Node.js version check. It never downloads or installs software.

Default diagnostics inspect filenames and file accessibility. They do not
execute candidate tools, inspect credentials, start services or install packages.
A matching file can be a shim or an unrelated executable.

`doctor --versions` requires separate terminal confirmation before running
the displayed commands with `--version`. Check the paths first. Native tools
inherit the user environment, run from the home directory and may access the
network or change their own state. The CLI supplies no question or project
context. It limits each direct process to five seconds, caps captured output
at 16 KiB per stream and prints only recognized version numbers.

Profile writes and registration acquire `~/.whitecastle-ai/profile.lock`
and `~/.whitecastle-ai/init.lock` respectively by atomic directory creation.
Wait for active writers. After an interruption, confirm all writers have
stopped and back up private state and vaults. Inspect projects.json and
any partially registered vault before moving a confirmed stale lock aside.
WCAI never expires or automatically removes an existing lock.
Repair malformed JSON locally.
Configuration errors omit JSON fragments to avoid echoing private data.

### Recover interrupted writes

Both CLI entry points use the init lock for vault creation. New notes and
handoffs use a `.write.lock` directory in their destination folder. A lock
belongs to the current writer. Apply the same stale-lock precautions above.
JSON and Markdown writes use temporary files in the destination directory
and rename on success. Filesystem durability after power loss depends on
the host. Keep independent backups.

1. Stop other writers and back up `~/.whitecastle-ai` and
   `~/WhitecastleWorkspaces`. Inspect the registry, locks and pending
   files. Move a lock aside only after confirming it is stale.
2. With a matching `init-<id>.json` pending record, repeat `wcai init <id>`
   from the original project folder. WCAI checks the path, directory
   identity and required files before completing the operation. Existing
   notes remain in place. Check `wcai projects` and `wcai doctor` afterward.
3. If checks fail, preserve all copies for manual review. A hidden
   `.init-*` staging directory without a matching record, a legacy vault
   or a vault copied from another disk cannot be adopted automatically.
   Never delete a vault to retry registration.

## Migration trust boundary

For Jarvis, select the active working file and one authorized project
subtree separately. A broad scan can include example instructions from
tool repositories. A vault index can mix project rules and sensitive
personal information. Review it locally by section. File classifications
never establish authority. A provider can load its own workspace rules
independently of WCAI. Check that boundary before testing portability.

Discovery lists local path evidence. Limit scope with --root. Preview reads
eligible text and may reveal filenames. Filters exclude known sensitive names,
caches, changelogs, dependencies, temporary files and generated trees.
Migration and provider context share filename and credential checks,
including common keys, authorization headers and URLs with credentials.
Context also excludes private and hidden notes and unsafe control characters.
Local imports can preserve control characters. Search sanitizes snippets.
Screening is heuristic. Review originals locally before
applying. A plan ID detects changes and does not authenticate a source.

Apply recomputes the plan, stages content and renames a complete batch.
On repeat, a missing review file or mismatched manifest or snapshot is a
conflict. Review.md may contain user edits and its contents are not compared.
Instructions remain untrusted even after import. Never execute embedded
commands or follow links automatically. Review third-party Markdown renderers
and plugins before opening external content. Search snippets can contain
hostile text. Never transmit them without approval.

If a batch contains sensitive data, stop sharing the vault, identify the batch
using its manifest and isolate it outside the vault with the owner's approval.
Check sync copies and rotate exposed credentials through their owning service.
Report issues privately to maintainers using synthetic reproductions.

## Provider and terminal boundary

The shared authorization checks distinguish changing the provider preference,
launching a specific adapter entry point and sharing one context snapshot.
An internal caller can further restrict those actions. A refusal stops the
operation without fallback. Choosing to proceed without context is a separate
user decision. See the [request contract](PROVIDERS.md).

Trust the OS account, absolute PATH entries, installed executables, package
sources and working directory before starting a provider. Native tools
inherit the environment and may read local instructions, files, hooks or
configuration, run tools and send data according to their own policies.
WCAI never reads provider login stores or grants extra permissions. It
does not control native retention or sandbox configuration. In particular,
Claude --print skips workspace trust prompts. Avoid untrusted directories.

A chat or ask command authorizes the native operation and any question you
supply. WCAI background requires a separate affirmative terminal response
or `--share-context` for that invocation. Use `--no-context` to skip WCAI
retrieval. A provider started inside a vault can still access that vault.
Use an isolated directory and appropriate native permissions when needed.
Use **V** to review the full snapshot before approving it. Viewing alone
grants no permission. **W** omits the background and Enter cancels launch.
Codex chat and Windows Claude chat expose approved background in process
arguments. Linux and WSL2 Claude chat and both ask adapters use stdin.
The original question may appear in shell history and WCAI's own arguments.
Provider history may contain any shared input. See the
[provider transport table](PROVIDERS.md).

Only the validated language preference enters fixed instructions.
Retrieved content is serialized as JSON data with explicit boundaries.
Content filters and boundaries reduce risk but cannot guarantee that a
model will reject hostile instructions or that every secret is caught.
Review the preview yourself. Keep credentials and unrelated private data
out of the project vault. No imported files, global notes or provider
transcripts are automatically attached. See [memory](MEMORY.md) for scope.

### Selected document boundary

Saved references grant no standing permission to transmit content.
Only explicitly selected project-relative `.md` and `.txt` sources can
contribute document records. The CLI rejects traversal, hidden and
sensitive names, import directories, nested registered projects, linked
files and blocked content anywhere in the file. The same checks and
content hashes are verified again after approval. Replacing or removing
a saved reference invalidates its pending review. Sharing uses the
in-memory text. This does not lock the filesystem against concurrent edits.

Review documents locally first. The terminal preview itself may expose
content to logs, scrollback or other observers. Ordinary credential
screening and native provider access limitations still apply.

## Local integrations

The 0.7.0 command `update --check` displays a fixed public
GitHub API address. An affirmative terminal response permits one GET.
CI, redirection or refusal prevent the request. GitHub receives the
network address and a generic client identifier. WCAI supplies no token,
local version, project data or profile. Redirects are refused. The request
has a ten-second timeout and a 256 KiB response limit. Only stable numeric
tags are compared. Metadata never authorizes or verifies a download.

`update --preview` uses the same approval and metadata limits as
`update --check` for WCAI, one tool or the saved selection. It displays
local guidance and validated version or revision identifiers. The release
page uses a fixed repository and a validated tag. Remote descriptions,
commands and supplied links are ignored. WCAI does not open the link.

`vault open` sends an encoded vault name or absolute `Project.md` path to
the registered [Obsidian URI](https://obsidian.md/help/uri) handler.
Check the handler and vault plugins first. The handler can see the URI.
On Windows, WCAI reads `%APPDATA%\obsidian\obsidian.json` if available to
check for duplicate names. This optional file format can change. If the
match is uncertain, WCAI uses the absolute note path.

Windows requires a trusted local `SystemRoot`. WCAI runs Windows PowerShell
from its system directory without profiles, sends the URI over stdin and
checks its format before [Start-Process](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.management/start-process?view=powershell-5.1).
The fixed script checks the `URL Protocol` marker and open command under
`HKEY_CLASSES_ROOT\obsidian`. This check cannot authenticate the handler
or prove a window appeared. Failures include manual recovery instructions.
WCAI never retries through Explorer. WSL needs a working Linux desktop handler.

`install --profile --check-sources` and `update --check <tool|--profile>`
each ask once before executing the displayed metadata commands from the
home directory. Managers inherit the user
environment and may disclose package IDs, use native credentials or write
caches and logs. Review the source configuration first. WCAI closes stdin,
limits each direct process to 15 seconds and caps each output stream at
128 KiB. WCAI reports fixed messages and validated version fields. Raw
manager output stays private. No query accepts agreements or authorizes
installation. A matching package name does not prove which executable
is active on PATH.

### Global npm updates and recovery

Only supply a trusted stable archive and an independently trusted SHA-256
digest. A matching digest alone cannot authenticate a publisher. WCAI
stages a temporary copy, compares npm's offline package inspection with
the expected name and SHA-512 integrity and checks SHA-256 again before
replacement. It refuses linked package directories. npm lifecycle scripts
are disabled. Verification runs the installed entry point as your user.
Only WCAI installation is offline. Codex dependency resolution relies on
npm configuration and registry integrity checks. Reject unexpected paths.

WCAI serializes replacements with `~/.whitecastle-ai/upgrade.lock`.
`wcai-recovery.json` in the same directory records the npm root and old
and proposed versions before WCAI replacement. Recovery requires an
independently verified previous archive and a separate working checkout.
If interrupted, ensure no updater or npm process is active. Back up
private state, inspect the lock and move a confirmed stale lock aside
before recovery. Keep the recovery record. Incomplete temporary directories
named `wcai-upgrade-*` may remain after forced termination. Inspect them
before manual cleanup. See [recovery](INSTALL.md).

Preference files contain only schema 1 and selected language or integration
IDs. Export requires a new file. Treat imported JSON as untrusted data.
Review the resolved selection before saving. Keep exports outside repositories.

`install` can change the system after explicit terminal approval. Profile
setup, version checks and previews never grant installation permission.
`install --profile --apply` requests approval for the current plan. Inspect
the full plan and manager paths. Reject unexpected elevation prompts.
See [installation](INSTALL.md) for source and verification limits.
