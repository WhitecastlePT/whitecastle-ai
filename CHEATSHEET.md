# wcai cheat sheet

Quick reference for Whitecastle AI 0.3.0 · Linux (Bash) and Windows (PowerShell) · Node.js 22+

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

## Quick reference

| Command | Where | Result |
| --- | --- | --- |
| `wcai` or `wcai status` | Anywhere | Show profile and current context |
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
| `wcai doctor` | Anywhere | Check local paths and vault structure |
| `wcai legacy plan demo` | Anywhere | Preview vault files without writing |
| `wcai --help` or `wcai --version` | Anywhere | Show help or version |

Project means the registered folder, its subdirectories or its vault. Omit the ID in `wcai vault` when inside the project.

## Migration · both shells

Run the preview from your registered project. Replace the sample folder and PLAN with the actual path and printed plan ID. Review sensitive material before applying.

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

