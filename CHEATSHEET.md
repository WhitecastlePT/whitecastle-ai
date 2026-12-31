# wcai cheat sheet

Quick reference for Whitecastle AI 0.4.0 · Linux and WSL2 (Bash) and Windows (PowerShell) · Node.js 22+

Use either `wcai` or `whitecastle-ai`. Run the first two commands in the cloned repository. Then switch to your own project directory.

## Linux · Bash

~~~bash
npm test
npm install --global .
wcai setup "Your name"
wcai language pt-PT
mkdir -p "$HOME/Projects/demo"
cd "$HOME/Projects/demo"
wcai init demo
wcai status
~~~

Use a user-writable npm prefix. If needed, install with `npm install --global --prefix "$HOME/.local" .` and add `export PATH="$HOME/.local/bin:$PATH"` to your Bash profile and current shell.

## Windows · PowerShell

~~~powershell
npm test
npm install --global .
wcai setup "Your name"
wcai language pt-PT
New-Item -ItemType Directory -Force -Path "$HOME/Projects/demo" | Out-Null
Set-Location "$HOME/Projects/demo"
wcai init demo
wcai status
~~~

Replace the example path with an existing folder. Register it once. Use a short ID starting with a lowercase letter, followed by lowercase letters, digits or hyphens (40 characters maximum). Set the response language before creating a vault. Use `wcai language en` to restore the default for future vaults.

## Setup and provider preferences

Run `wcai setup` or `wcai configure` in a terminal. Profiles are minimal,
developer, researcher, full and custom. No software is installed by setup.
For unattended use, supply flags as shown below. Use `none` to clear integrations.

~~~sh
wcai configure --non-interactive --name "Demo" --language en --profile custom --integrations git,gh,ollama
wcai providers
wcai provider list
wcai provider detect
wcai provider use ollama
wcai provider status
~~~

Provider selection only saves a preference. See [provider IDs](docs/PROVIDERS.md).
Use `--name` when combining a display name with setup flags. If another
writer changes the profile during setup, retry with the updated defaults.
To manage WCAI itself, run `node cli.js init whitecastle-ai` once from the
repository root. The same session, resume and memory commands apply.

## Quick reference

| Command | Where | Result |
| --- | --- | --- |
| `wcai` | Anywhere | First interactive setup, otherwise status |
| `wcai status` | Anywhere | Show profile and current context |
| `wcai projects` | Anywhere | List registered IDs and paths |
| `wcai vault demo` | Anywhere | Print the folder to open in Obsidian |
| `wcai stack` | Project | Detect languages and tools |
| `wcai agents` | Anywhere | List available roles |
| `wcai skills` | Anywhere | List assistant procedures |
| `wcai memory add "Keep CSV in UTF-8"` | Project | Save a project note |
| `wcai memory global "Prefer concise answers"` | Anywhere | Save a personal note |
| `wcai memory search "CSV"` | Project | Search project and personal notes |
| `wcai memory search "CSV" --all` | Anywhere | Include every registered vault |
| `wcai session "Export done. Test accents next."` | Project | Save a handoff |
| `wcai resume` | Project | Read the latest handoff |
| `wcai resume demo` | Anywhere | Resume by ID |
| `wcai doctor` | Anywhere | Inspect environment, tools, paths and vault structure |
| `wcai legacy plan demo` | Anywhere | Preview vault files without writing |
| `wcai --help` or `wcai --version` | Anywhere | Show help or version |

Project means the registered folder, its subdirectories or its vault. Omit the ID in `wcai vault` when inside the project.

## Migration · both shells

Run the preview from your registered project. Replace the sample folder and PLAN with the actual path and printed plan ID. Review sensitive material before applying.
If an existing batch conflicts, inspect its manifest and edited notes before retrying.

~~~sh
wcai migrate
wcai migrate --root "$HOME/Projects"
wcai migrate --guide
wcai migrate --source "$HOME/Jarvis"
wcai migrate --source "$HOME/Jarvis" --apply PLAN
~~~

## Open a workspace from anywhere

Linux · Bash

~~~bash
wcai resume demo
cd "$(wcai vault demo)" && claude
~~~

Windows · PowerShell

~~~powershell
wcai resume demo
Set-Location -LiteralPath (wcai vault demo)
claude
~~~

Claude Code requires a separate installation. Inside Claude Code, use **/recap** to resume, **/triage** to organize ideas, **/decision** to compare options, **/literature** to review a source or **/handoff** to draft a summary. Save reviewed summaries with **wcai session** in either shell. Keep secrets out of notes and shell history.

