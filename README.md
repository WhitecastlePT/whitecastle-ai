# Whitecastle AI

Keep a local project notebook across terminal sessions. Run `wcai` inside a registered project or its vault to see your profile, active project and latest handoff. From anywhere else, use `wcai resume demo` to retrieve a saved summary by name.

![Whitecastle AI architecture with local components in teal and planned integrations in gold](architecture.png)

## Install on Windows

Use Node.js 22 or newer. From a checkout of this repository, run these PowerShell commands.

```powershell
npm test
npm install --global .
wcai setup "Your name"
wcai language pt-PT
```

English is the default. Choose a language tag before creating a vault. For example, `pt-PT` asks assistants to respond in European Portuguese. Commands, terminal messages and shared templates stay in English. Your notes retain their original wording. Changing language affects newly generated instructions only. To change an existing vault, edit the response preference in its AGENTS.md, CLAUDE.md and agent files.

## Start a project

Open a terminal in your own project folder outside this checkout.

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

Version 0.2.1 generates five role descriptions and five skills. An external assistant interprets these files. Automated orchestration, MCP connections, editor extensions, provider switching and SQLite indexing are planned. The diagram shows the intended integration points.
