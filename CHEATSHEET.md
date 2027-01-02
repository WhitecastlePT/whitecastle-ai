# wcai cheat sheet

### Moving a project

Follow the [manual recovery guide](docs/INSTALL.md). Export preferences
separately. Register a new destination before copying reviewed Markdown.
Verify `wcai session resume` and `wcai context preview` before sharing.

### Local workflow plugins

In 1.0.0, create the `plugins` directory under
`~/.whitecastle-ai` in your home directory. Save this UTF-8 JSON as
`morning.json` there after reviewing the steps.

```json
{"api":1,"id":"morning","steps":["brief","recall","git"]}
```

In a registered, trusted Git project, run

```sh
wcai plugin preview morning --topic "exports"
wcai plugin run morning --topic "exports"
```

Preview lists operations without running them. Run shows the current
plan again. Decline any prompt to cancel the whole plan before access.
Use each step at most once in any order. Remove `git` for a non-Git project.
Supply `--topic` exactly when using `recall`. To disable the plugin, move
its JSON file out of the plugins directory.

### Local agent handoffs in 1.0.0

Run the commands below in PowerShell or a shell. At the `wcai [project] >`
prompt, use `/brief` for pending work, `/git` for a summary with Git status,
or `/exit` to return to the shell.

```sh
wcai agents
wcai ollama list
wcai workflow preview architect reviewer tester --task "Review a CSV export"
wcai workflow run architect reviewer tester --task "Review a CSV export"
```

Select an installed model first with `wcai ollama use NAME`. Review the
displayed messages. Y sends once, W removes the preceding answer and
displays the revised messages, and N or Enter stops the workflow.
Use Ctrl+C to interrupt an active request.

From a trusted registered Git project, try
`wcai workflow preview reviewer --tool git_status --task "Assess change counts"`.
Replace `preview` with `run` to approve one local status check. At the
second prompt, W removes the counts, Y sends the displayed messages to
Ollama and N stops before sending. No filenames or diffs are included.

### Local workflows in 1.0.0

Inside a registered project, choose any order of brief, git and recall.
Use each at most once. Include a topic only for recall.

```sh
wcai workflow preview brief git recall --topic "export format"
wcai workflow run brief git recall --topic "export format"
```

Git requires a trusted repository root. Omit git for a vault-only review.
Press Enter to decline. All permissions are required before the first step.

### Google Antigravity CLI

```sh
wcai antigravity login
wcai antigravity status
wcai antigravity usage
wcai ask --provider antigravity --no-context "Reply only WCAI_OK"
wcai chat --provider antigravity
```

Optionally persist the preference with `wcai switch antigravity`.
Switch back with `wcai switch codex`.

### Gemini and compatible APIs in 1.0.0

After native Gemini sign-in or [API configuration](docs/PROVIDERS.md),
use a one-time provider override to keep your preferred provider.

```sh
wcai ask --provider gemini --no-context "Hello"
wcai chat --provider gemini
wcai ask --provider openai-compatible --no-context "Hello"
wcai chat --provider openai-compatible
```

### Local Ollama in 1.0.0

Use `wcai ollama pull smollm2:135m` to request a missing model.
Review the registry transfer and disk impact before approving.
Existing tags are skipped. Selection stays unchanged.

Replace NAME with a model listed by the first command.

```sh
wcai ollama list
wcai ollama use NAME
wcai ask --provider ollama --no-context "Hello"
wcai chat --provider ollama
```

Use `/exit` to finish chat. Optionally select it with `wcai switch ollama`.

Quick reference for Whitecastle AI 1.0.0 · Linux and WSL2 (Bash) and Windows (PowerShell) · Node.js 22+

### Daily review in 1.1 development

Ask “What do I have pending since yesterday?” in the local prompt.
Use `/all` before `/brief` to cover all registered projects. The shell
command `wcai brief` already covers all projects. Use `/git` to opt in
to Git checks. Declining shows the same local notes without Git.
An edit date belongs to the source file. Check the cited line before
assuming the decision itself was made on that date.

Run `wcai` after setup. At the local prompt use `/projects`, `/use demo`,
`/all`, `/brief`, `/find export format`, or `/git` for a confirmed Git check.
Use `/chat` to move to native chat, or `/exit` to leave. An empty line exits.

Save separate notes inside a registered project. Run the brief anywhere.

```sh
wcai memory add "- [ ] Review the migration"
wcai memory add "Decision: Keep the current schema"
wcai brief
wcai brief demo
wcai brief demo --git
wcai resume demo
wcai session draft --git
```

Run the draft command in the project. Verify the commit, add test evidence
and decisions, then enter the reviewed line with `wcai session save`.

### Recall by topic

For example, save these two notes in a registered demo project.

```sh
wcai memory add "Decision: Require authentication for exports [[EXP-42]]"
wcai memory add "- [ ] Verify the login prompt [[EXP-42]]"
wcai recall "authentication"
wcai recall --project demo "authentication"
wcai recall --all "authentication"
```

The decision matches directly. Its shared label also retrieves the task
in the same project. The last two commands work from any directory.

### Document excerpts in 1.0.0

Paths are relative to the registered project root. Use your own existing
Markdown or plain text files. The examples use the installation guide in this repository.

```sh
wcai reference add guide docs/INSTALL.md
wcai reference list
wcai context preview --ref guide "setup"
wcai context explain --ref guide "setup"
wcai ask --ref guide "How does setup work?"
wcai chat --attach docs/INSTALL.md --topic "setup"
wcai reference remove guide
```

In the terminal, `R 1` drops document one and shows the revised background.
`Y` shares once, `W` omits all background and Enter cancels. See
[document review](docs/PROVIDERS.md) for transport privacy and limits.

### Optional project search

Run these commands in a registered project with Node.js and built-in SQLite FTS5.

- `wcai index rebuild` replaces the project index from local Markdown.
- `wcai index search "release plan"` finds passages containing both words.
- `wcai index export "release plan"` prints Markdown excerpts with source IDs.

To include imported snapshots, add `--imports` immediately after both
`rebuild` and the search or export action. Rebuild after edits. Use
`wcai memory search` for the original line search.

Use `wcai update --check` to compare the running WCAI version with the
latest stable GitHub release. Review the URL and confirm once. Enter
cancels. The check never installs an update.

- `wcai update --check git` checks the Git package alone.
- `wcai update --check --profile` checks detected tools in your saved selection.
- `wcai update --preview` reviews a WCAI release and recovery options.
- `wcai update --preview docker` reviews the Docker package and service impact.
- `wcai update --preview --profile` reviews the saved selection in one batch.

Choose either a check or a preview. Both request fresh metadata.
Review the displayed commands before approving. Managers can contact their
sources and update caches. If a result is unknown, check the original installer.

### Maintenance in 0.7.0

- `wcai preferences export portable.json language,integrations` writes a new file.
- `wcai preferences import portable.json` previews and confirms local changes.
- `wcai update --apply wcai FILE.tgz SHA256` upgrades a global npm package.
  Use `codex` for the supported tool. Replace both placeholders with the
  reviewed archive path and independently trusted digest.
- `node cli.js update --recover wcai OLD.tgz SHA256` restores the recorded
  prior stable version from an independent checkout.

Read [the upgrade procedure](docs/INSTALL.md)
before making changes. Keep backups and a working checkout.

For first launch from the extracted source use `.\start.cmd` on Windows
or `bash ./start.sh` on Linux and WSL2. Without a global install, use
`node /path/to/whitecastle-ai/cli.js` in place of `wcai` from your project.

The optional global install provides both `wcai` and `whitecastle-ai`. Run the first two commands in the cloned repository. Then switch to your own project directory.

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
wcai provider detect --json
wcai provider use ollama
wcai provider status
~~~

Use `--json` with provider list, detect or status for a passive report.
Provider selection saves a preference. Only Codex and Claude Code support
execution. See [provider IDs](docs/PROVIDERS.md).
Use `--name` when combining a display name with setup flags. If another
writer changes the profile during setup, retry with the updated defaults.
To manage WCAI itself, run `node cli.js init whitecastle-ai` once from the
repository root. For interrupted registration follow [storage recovery](docs/SECURITY.md)
before retrying from the same directory. Follow [development session recovery](docs/DEVELOPMENT.md)
when returning to the checkout with Codex or Claude Code.

## Chat, ask and continue

The chat and ask commands launch real providers. Use trusted folders,
check provider charges and review context before sharing. Leave the first
chat before saving your approved summary.

~~~sh
wcai dashboard --no-color
wcai dashboard --ascii --no-color
wcai switch claude
wcai chat
wcai session save "Implemented CSV export. Check encoding next."
wcai session list
wcai session show
wcai switch codex
wcai session resume
wcai context
wcai context preview "How should I test encoding?"
wcai context explain "How should I test encoding?"
wcai ask "How should I test encoding?"
wcai chat --provider codex --no-context
wcai chat --provider claude --no-context
wcai ask --provider codex --no-context "Explain UTF-8"
wcai ask --provider claude --no-context "Explain UTF-8"
wcai ask -- "--no-color means what?"
~~~

Put WCAI options before the first question word. Use `--` before a question
starting with an option. Ask runs without a deadline unless you set
`WCAI_ASK_TIMEOUT_MS` to a positive number of milliseconds. Chat ignores it.

At the context prompt choose **V** to inspect the full background, **Y**
to share it once, **W** to omit it or **N** to cancel (default).
Use `--share-context` for one explicit approval without prompting. Redirected
calls omit context by default. Shared chat background appears in process
arguments with Codex and with Claude on Windows. Use `--no-context` to avoid it.
Claude print mode skips workspace trust prompts. Review [security](docs/SECURITY.md).

## Local tools

Use `wcai install --profile --dry-run` to preview only the saved selection.
Use `wcai install --profile --check-sources` to approve metadata queries
for missing selections. Managers may access the network.
Use `wcai install --profile --apply` to review and approve the current plan.
On Windows, reopen PowerShell after installation to refresh PATH.
The dashboard and the first two commands below cover the entire catalog.

~~~sh
wcai install --dry-run
wcai install missing --dry-run
wcai install codex --dry-run
wcai vault path
wcai vault status
wcai vault open
~~~

For all tools or one named tool, omit `--dry-run` to request installation
with terminal approval.
See [installation](docs/INSTALL.md). Register the folder once in Obsidian.
On Windows, exit code 0 confirms URI dispatch. Check the vault window
yourself. If it does not appear, open the folder printed by
`wcai vault path` manually in Obsidian. Check `obsidian://` in Windows
Default apps if registration fails. If a project is named open, status or
path, the original one-argument lookup wins. Use `wcai vault open demo`
to specify both.

## Quick reference

| Command | Where | Result |
| --- | --- | --- |
| `wcai` | Anywhere | Interactive setup and dashboard, redirected status |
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
| `wcai doctor --versions` | Terminal | Review and approve version checks for saved integrations |
| `wcai doctor --versions git` | Terminal | Check one tool without changing the saved selection |
| `wcai doctor --versions git --min 2.40.0` | Terminal | Compare against an example minimum for this check only |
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
# 1.1 development only. Choose a separate folder dedicated to one project.
wcai migrate --vaults "$HOME/WorkVaults"
wcai migrate --vaults "$HOME/WorkVaults" --apply PLAN
wcai migrate --topics authentication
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

