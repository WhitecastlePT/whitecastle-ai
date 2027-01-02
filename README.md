# Whitecastle AI

On the 1.1 development branch, run `wcai brief` for a dated local review.
Each task and decision cites its project, Markdown file and line. Use
`wcai brief demo --git` for a trusted registered project to compare its
saved handoff with local HEAD. See [daily review](docs/MEMORY.md).

Version 1.0.0 supports manual recovery of selected project notes, handoffs
and preferences. The [acceptance review](docs/DEVELOPMENT.md) details
platform coverage and deferred fresh-account and second-computer trials.

For first launch, tool detection, installation and maintenance, follow
the [installation guide](docs/INSTALL.md).

Moving to another machine? Follow the [manual recovery guide](docs/INSTALL.md)
to transfer selected preferences, notes and handoffs without replacing local edits.

Whitecastle AI 1.0.0 supports local JSON workflow plugins.
See the [morning plugin example](CHEATSHEET.md)
to combine project brief, topic recall and Git status with separate grants.

In a registered project, try
`wcai workflow preview architect reviewer --task "Compare CSV and JSON"`
and choose an installed model with `wcai ollama use NAME`.
Replace `preview` with `run` for a local review. Each role receives
only the reviewed messages. No automatic access to project files is granted.

Add `--tool git_status` before `--task` to offer aggregate Git counts to
the first role. Approve local MCP access and the model request separately.
For project progress, use `/git` in the local conversation to see the
latest handoff and pending work alongside Git status. A clean working
tree alone cannot establish completion or remote synchronization.

Whitecastle AI 1.0.0 supports ordered, local workflows. From a registered
project run `wcai workflow preview brief recall --topic "exports"`.
Replace `preview` with `run` in a terminal to approve each step once.

Google Antigravity CLI is available as `antigravity` in 1.0.0.
Install the official `agy` executable, then run `wcai antigravity login`
and `wcai antigravity status`. Try `wcai chat --provider antigravity`.
See [provider setup and permissions](docs/PROVIDERS.md) before sharing context.

For missing Ollama models, run `wcai ollama pull model:tag` in a terminal.
Use an explicit library model and tag. Review the download before approving.

Whitecastle AI also supports Gemini CLI and OpenAI-compatible
Chat Completions services. See [provider configuration](docs/PROVIDERS.md)
before sending a request. Selecting a provider does not authenticate it.

Version 1.0.0 supports local Ollama inference. Start a trusted
local service, run `wcai ollama list` and use an exact installed model name
with `wcai ask --provider ollama --model NAME --no-context "Hello"`.
See [provider setup](docs/PROVIDERS.md) for chat and privacy boundaries.

After setup, run `wcai` again in an interactive terminal. This opens a local conversation below the dashboard. Try “What is pending?”
or “What did we decide about authentication?”. Outside a registered project
the local search spans registered projects. Use `/use demo` to narrow it.
Only `/chat` hands off to the preferred provider after its consent prompt.
Use `wcai dashboard` for a single screen.

Run `wcai brief` from any directory to review
registered projects locally. Use `wcai brief demo` to limit the report
to one project and `wcai resume demo` to read its latest handoff.
Add `--git` to check local changes and compare HEAD with the saved handoff
in trusted repositories. Run `wcai session draft --git` inside the project
to prepare a new summary for review.
To find a decision and related work, try `wcai recall "authentication"`
inside a project, or `wcai recall --all "authentication"` from anywhere.
Each excerpt identifies the project, file, line and reason for inclusion.
See [memory](docs/MEMORY.md) for selection rules.

The latest stable release is [1.0.0](https://github.com/WhitecastlePT/whitecastle-ai/releases/tag/v1.0.0).
Version 1.0.0 includes optional [project indexing](docs/MEMORY.md).
In a registered project run `wcai index rebuild`, then `wcai index search "terms"`.
This local search requires a Node.js build with SQLite FTS5. It never starts a provider.

Whitecastle AI also supports [selected document excerpts](docs/PROVIDERS.md).
In a registered project, try `wcai context preview --attach docs/INSTALL.md "setup"`.
Use `wcai ask --attach docs/INSTALL.md "Explain setup"` to review the selected
passage and approve a single request. Document sharing requires a terminal.

Version 0.7.0 adds [update checks](docs/INSTALL.md).
`wcai update --check` compares WCAI with the latest stable GitHub release.
Use `wcai update --check git` for one package or `wcai update --check --profile`
for selected integrations. Replace `--check` with `--preview` to see the
source, likely impact and recovery steps in the same lookup. Each check
requires confirmation. Existing installations stay in place.

The CLI also supports [verified archive upgrades and portable
preferences](docs/INSTALL.md). Upgrade support
is limited to stable, unlinked global npm installations of WCAI and Codex.
Use a separate trusted checkout for recovery.

Whitecastle AI keeps your identity, project notes and reviewed handoffs on your computer. Start Codex or Claude Code from the current directory and choose what background to share. All notebook commands work offline without a provider or Obsidian.

See the [architecture and data flows](docs/ARCHITECTURE.md). In the source
checkout, open `docs/architecture-1.0.html` in a browser and read
`docs/ECOSYSTEMS.md` for the post-release comparison. The earlier
`architecture.png` is a historical reference.

## Install on Windows 11, Linux and WSL2

See the [command cheat sheet](https://github.com/WhitecastlePT/whitecastle-ai/blob/main/CHEATSHEET.md) for Bash and PowerShell examples.

From the [1.0.0 source](https://github.com/WhitecastlePT/whitecastle-ai/releases/tag/v1.0.0), run `.\start.cmd`
on Windows or `bash ./start.sh` on Linux and WSL2. If Node.js 22+ is
missing, follow the recovery instructions and repeat the same command.
With Node.js available, first launch starts guided setup in a terminal.
Later launches open the dashboard. No npm or global install is needed.
See [first launch and recovery](docs/INSTALL.md) for a new computer.

The npm package is private. For optional global commands from a checkout
with Node.js 22+ and npm, run the following in Bash or PowerShell.

```powershell
npm test
npm install --global .
wcai setup
wcai language pt-PT
```

In an interactive terminal, running `wcai` without a profile starts setup.
Later runs show the dashboard. Use `wcai configure` to change preferences or
`wcai setup "Your name"` to update just the name. Use `wcai status` to
skip setup. Without a terminal or with CI set, bare `wcai` only shows status.

Run `wcai dashboard` for the version, identity, language, current project,
stack, vault status, note and session counts, catalog totals, preferred
provider, CLI availability and missing tools. The dashboard wraps to the
terminal width. Use `--no-color` for plain output and `--ascii` for simple
separators. WCAI also disables styling for `TERM=dumb` or a nonempty
`NO_COLOR`. Names and notes keep their original language.

### Profiles and providers

Profiles suggest optional tools. Setup saves preferences locally and installs
nothing. Choose Minimal for no defaults, Developer for npm, Git, GitHub CLI,
Codex and Docker, Researcher for Obsidian, Python and Ollama, Full for every
listed tool or Custom for your own list. Override any list with comma-separated
IDs or `none`. For automation, use explicit flags.

Interactive setup shows a read-only plan
for the integrations you chose. Repeat it with `wcai install --profile --dry-run`.
An empty selection stays empty. The standalone `wcai install --dry-run`
still checks all nine tools. Neither preview runs a package manager.
Optionally run `wcai install --profile --check-sources` to review and
approve metadata queries for missing selections. Managers may use the
network. A listing does not guarantee a successful installation.
When ready to install, use `wcai install --profile --apply`. Review the
fresh plan and confirm in the terminal. Detected tools are skipped.
If a Windows installer succeeds but detection fails, reopen PowerShell
and check the [Windows discovery notes](docs/INSTALL.md) before retrying.

```sh
wcai setup --non-interactive --profile developer --integrations git,codex --language en
wcai install --profile --dry-run
wcai doctor
wcai providers
wcai provider detect
wcai provider detect --json
wcai provider use codex
wcai provider status
```

Provider inspection supports [versioned JSON](docs/PROVIDERS.md) without
starting a provider. It reports supported input transports and discovery.
Doctor reports platform, free memory, Node.js and available command files,
then checks registered vaults. CLI detection cannot confirm login or runtime
health. Use `wcai install --dry-run` to check package manager options.
See [providers](docs/PROVIDERS.md) and [installation](docs/INSTALL.md).

Run `wcai doctor --versions` for saved integrations
or `wcai doctor --versions git` for one tool. Review the resolved commands
before approving any launch. WCAI checks the running Node.js version against
its package requirement. To check a requirement of your own, use
`wcai doctor --versions git --min 2.40.0`. The minimum applies to that
invocation only. A recognized response confirms that the CLI answered.
Authentication, model readiness and Docker daemon status remain unchecked.

English is the default. For example, `pt-PT` asks assistants to respond in European Portuguese. Commands, terminal messages and shared templates stay in English. Changing language affects future context and newly generated instructions. To change an existing vault, edit the response preference in its AGENTS.md, CLAUDE.md and agent files.

## Start a project

Open a terminal in your project folder. To develop WCAI itself, run
`node cli.js init whitecastle-ai` at the checkout root instead of registering
the example below. Use `node cli.js` in place of `wcai` without a global install.

```powershell
wcai init demo
wcai stack
wcai memory add "CSV exports must preserve accents."
wcai session "CSV export implemented. Next, test accented names."
wcai vault
```

If registration stops midway, check [recovery instructions](docs/SECURITY.md)
before repeating `wcai init demo` in the same project folder. Preserve
the vault and private state. A retry can finish a matching pending registration.

Optionally open the printed folder as an Obsidian vault once. Use `wcai vault open`
to request it again. Edit Project.md in the vault to describe the actual task.
In Claude Code inside the vault, try `/recap` or `/handoff`.

On Windows, WCAI checks the `obsidian://` registration and uses Windows
PowerShell to request the vault. When several vaults share a name or the
local list cannot confirm the folder, WCAI requests the absolute path to
`Project.md`. A successful request cannot confirm which window appeared.
If the vault does not appear, use `wcai vault path` and choose **Open folder
as vault** in Obsidian. For a missing protocol, start Obsidian once and
check the `OBSIDIAN` link type in Windows Settings under **Apps → Default apps**.

## Move a task between providers

Install and sign in to each CLI separately. Use trusted working directories.
The following example makes real provider requests that may incur charges.
After the Claude session, review the summary yourself before saving it.

```sh
wcai switch claude
wcai chat
wcai session save "CSV export complete. Test Unicode columns next."
wcai switch codex
wcai session resume
wcai context preview "Which tests should I run?"
wcai ask "Which tests should I run?"
```

Interactive calls summarize the selected sources, project, provider, byte
budget and privacy risks. Press **V** to inspect the exact background,
**Y** to share it once, **W** to continue without it or **N** to cancel.
Enter cancels. Use `--no-context` to skip retrieval. Redirected and CI calls
omit WCAI context by default. `--share-context` approves one invocation,
including in scripts. Shared Codex chat context and shared Claude chat
context on Windows are visible in process arguments. Claude chat on Linux
and WSL2 and both providers' `ask` commands use stdin for shared context.
Provider-native project access, instructions,
permissions and retention still apply. Claude print mode skips its workspace
trust dialog. See [security](docs/SECURITY.md) before use.

## Find earlier work

```powershell
whitecastle-ai
wcai projects
wcai resume demo
wcai memory global "Prefer short answers."
wcai memory search "CSV" --all
wcai agents
wcai skills
wcai doctor
```

Search includes personal notes and the current project by default. Use `--all` for every registered vault. Search warns about missing vaults and returns up to 25 matching lines from available sources. The CLI records explicit notes and summaries. It does not import past chats or monitor your computer.

## Storage and privacy

- Each OS user has a profile, registry and personal notes under `~/.whitecastle-ai`.
- Project notes and assistant instructions live in `~/WhitecastleWorkspaces/<id>`. Keep these folders outside public repositories. Notes are plain text.
- `chat` and `ask` start model sessions or requests. Approved version checks can also start native CLIs with `--version`. External tools may transmit data according to their settings. Review notes before sharing.
- `install` can start package managers after approval. `vault open` starts a desktop launcher. WCAI cannot verify that Obsidian received the request.
- Stack detection uses filenames and extensions. Add custom mappings in `~/.whitecastle-ai/stack.json` using the format of [stack.json](stack.json). Any programming language can use handoffs.
- Older vaults keep their existing files and instructions. The CLI can search their original notes and sessions. Full structure validation applies to new vaults.

## Scope

WCAI generates five role descriptions and five skills. An external assistant interprets these files. Third-party MCP servers, editor extensions and further execution adapters are planned.

See the [vision and traceability matrix](docs/VISION.md),
[architecture](docs/ARCHITECTURE.md), [memory](docs/MEMORY.md),
[security](docs/SECURITY.md), [development](docs/DEVELOPMENT.md),
[contributing](CONTRIBUTING.md), [roadmap](ROADMAP.md) and [changes](CHANGELOG.md).

## Migration cheat sheet

Run discovery anywhere. Preview and import from inside a registered project. These examples work in Bash and PowerShell.

```powershell
wcai migrate
wcai migrate --root "$HOME/Notes"
wcai migrate --guide
wcai status
wcai migrate --source "$HOME/Notes/Jarvis"
# Replace PLAN with the 16 characters printed by the preview.
wcai migrate --source "$HOME/Notes/Jarvis" --apply PLAN
wcai memory search "architecture"
```

### Obsidian vaults (1.1 development)

From the registered destination project, select a vault or a parent folder
whose vaults all belong to that project. Preview reads eligible files and
displays paths and up to 12 topic labels per note. These can be private.

```powershell
wcai migrate --vaults "$HOME/Notes/Work"
# Check the destination, sources and exclusions. Substitute the printed plan ID.
wcai migrate --vaults "$HOME/Notes/Work" --apply PLAN
wcai migrate --topics
wcai migrate --topics authentication
```

WCAI recognizes directories containing a real `.obsidian` folder and reads
notes directly without starting Obsidian or plugins. Hidden subdirectories,
attachments and files outside detected vaults are excluded. For mixed
libraries, use `--source` on a selected subfolder instead. Only new
`--vaults` batches support this topic view. Split large collections into
separate vaults or use `--source` for smaller selections (5,000 files,
64 MB per plan, 200 KB per file).

Topics come from simple front matter tags, Markdown headings, hashtags
and simple wiki labels, with the filename as a fallback. Matching ignores
case and accents. Results show up to 50 groups and three source lines per
group. Use `wcai memory search` for free text. Imported instructions stay
inactive. Ordinary recall and automatic context exclude these snapshots.

### Fullstack Agent and multiple computers

For Jarvis, the source checkout includes a read-only pilot and rule
inheritance proposal in `docs/JARVIS.md`. A migration preview identifies
eligible files without activating their rules. Keep the existing vault
and agent available while checking coverage and project isolation.

Run discovery locally on each computer. For [Fullstack Agent](https://github.com/jaredrhod/fullstack-agent), check the agent home (often `$HOME/my-agent`) and preview the actual vault separately. Directories containing fullstack-agent.md are skipped as installer trees. Select individual user files if necessary. Review other tool repositories before applying. These imports do not transfer voice, face or automation services.

For offline consolidation, copy only selected Markdown sources to separate private folders on the destination machine. Preview each folder there. There is no automatic cross-device sync.

Discovery examines names under your home or a selected root. It looks for vault markers, assistant rules, skills and possible notebooks. Hidden folders are generally skipped except recognized assistant directories. Use an explicit source for a custom notebook or a single instruction file. Preview reads eligible files locally. A plan binds the project ID, source path, relative paths and file hashes. Review the paths and contents before applying. Secret filtering is best effort. Never import sensitive material into a synced vault.

Imports live under `Imports/<plan>` in the project vault. Open Review.md for the assistant checklist. The manifest maps original paths to SHA-256 filenames. Content is indented for review. Treat it as untrusted. No model is invoked and active instructions are never replaced. Reapplying the same plan checks the manifest, snapshots and presence of Review.md. A conflict stops the import and preserves existing files. A changed plan creates a separate snapshot. To undo, move the reviewed batch to a private location outside the vault.

This is a text migration, not a backup. It accepts UTF-8 Markdown, MDX, MDC and selected rule files. Links, embeds and formatting may need manual reconstruction. Export proprietary notebooks to Markdown first. Attachments, plugin settings, scripts and databases are outside scope. Limits are 200,000 bytes per file, 5,000 files, 64 MB per plan, 100,000 directory entries and 32 levels. Links and common dependency, system and private configuration folders are excluded. Review skipped counts and use smaller sources when needed.
