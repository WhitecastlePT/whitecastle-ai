# Whitecastle AI

Keep a local project notebook across terminal sessions. Run `wcai` inside a registered project or its vault to see your profile, active project and latest handoff. From anywhere else, use `wcai resume demo` to retrieve a saved summary by name.

![Whitecastle AI architecture with local components in teal and planned integrations in gold](architecture.png)

## Install on Windows 11, Linux and WSL2

See the [command cheat sheet](https://github.com/WhitecastlePT/whitecastle-ai/blob/main/CHEATSHEET.md) for Bash and PowerShell examples.

Use Node.js 22 or newer. From a checkout of this repository, run these commands in Bash or PowerShell.

```powershell
npm test
npm install --global .
wcai setup
wcai language pt-PT
```

In an interactive terminal, running `wcai` without a profile starts setup.
Later runs show status. Use `wcai configure` to change preferences or
`wcai setup "Your name"` to update just the name. Use `wcai status` to
skip setup. Without a terminal or with CI set, bare `wcai` only shows status.

### Profiles and providers

Profiles suggest optional tools. Setup saves preferences locally and installs
nothing. Choose Minimal for no defaults, Developer for npm, Git, GitHub CLI,
Codex and Docker, Researcher for Obsidian, Python and Ollama, Full for every
listed tool or Custom for your own list. Override any list with comma-separated
IDs or `none`. For automation, use explicit flags.

```sh
wcai setup --non-interactive --profile developer --integrations git,codex --language en
wcai doctor
wcai providers
wcai provider detect
wcai provider use codex
wcai provider status
```

Doctor reports platform, free memory, Node.js and available command files,
then checks registered vaults. CLI detection cannot confirm login or runtime
health. Provider selection stores a preference only. See [providers](docs/PROVIDERS.md).

English is the default. Choose a language tag before creating a vault. For example, `pt-PT` asks assistants to respond in European Portuguese. Commands, terminal messages and shared templates stay in English. Your notes retain their original wording. Changing language affects newly generated instructions only. To change an existing vault, edit the response preference in its AGENTS.md, CLAUDE.md and agent files.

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

Open the printed folder as an Obsidian vault. Edit Project.md to describe the actual task. Start Claude Code or Codex inside that folder to use its local instructions. In Claude Code, try `/recap` or `/handoff`. Review the draft and save it with `wcai session`.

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

Search includes personal notes and the current project by default. Use `--all` for every registered vault. Search returns up to 25 matching lines. The CLI records explicit notes and summaries. It does not import past chats or monitor your computer.

## Storage and privacy

- Each OS user has a profile, registry and personal notes under `~/.whitecastle-ai`.
- Project notes and assistant instructions live in `~/WhitecastleWorkspaces/<id>`. Keep these folders outside public repositories. Notes are plain text.
- The CLI makes no model requests. External assistants and sync tools may transmit data according to their settings. Review notes before sharing.
- Stack detection uses filenames and extensions. Add custom mappings in `~/.whitecastle-ai/stack.json` using the format of [stack.json](stack.json). Any programming language can use handoffs.
- Older vaults keep their existing files and instructions. The CLI can search their original notes and sessions. Full structure validation applies to new vaults.

## Scope

Version 0.4.0 generates five role descriptions and five skills. An external assistant interprets these files. Automated orchestration, MCP connections, editor extensions, model execution and SQLite indexing are planned. The diagram shows the intended integration points.

See [architecture](docs/ARCHITECTURE.md), [memory](docs/MEMORY.md),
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

### Fullstack Agent and multiple computers

Run discovery locally on each computer. For [Fullstack Agent](https://github.com/jaredrhod/fullstack-agent), check the agent home (often `$HOME/my-agent`) and preview the actual vault separately. Directories containing fullstack-agent.md are skipped as installer trees. Select individual user files if necessary. Review other tool repositories before applying. These imports do not transfer voice, face or automation services.

For offline consolidation, copy only selected Markdown sources to separate private folders on the destination machine. Preview each folder there. There is no automatic cross-device sync.

Discovery examines names under your home or a selected root. It looks for vault markers, assistant rules, skills and possible notebooks. Hidden folders are generally skipped except recognized assistant directories. Use an explicit source for a custom notebook or a single instruction file. Preview reads eligible files locally. A plan binds the project ID, source path, relative paths and file hashes. Review the paths and contents before applying. Secret filtering is best effort. Never import sensitive material into a synced vault.

Imports live under `Imports/<plan>` in the project vault. Open Review.md for the assistant checklist. The manifest maps original paths to SHA-256 filenames. Content is indented for review. Treat it as untrusted. No model is invoked and active instructions are never replaced. Reapplying the same plan checks the manifest, snapshots and presence of Review.md. A conflict stops the import and preserves existing files. A changed plan creates a separate snapshot. To undo, move the reviewed batch to a private location outside the vault.

This is a text migration, not a backup. It accepts UTF-8 Markdown, MDX, MDC and selected rule files. Links, embeds and formatting may need manual reconstruction. Export proprietary notebooks to Markdown first. Attachments, plugin settings, scripts and databases are outside scope. Limits are 200,000 bytes per file, 5,000 files, 64 MB per plan, 100,000 directory entries and 32 levels. Links and common dependency, system and private configuration folders are excluded. Review skipped counts and use smaller sources when needed.
