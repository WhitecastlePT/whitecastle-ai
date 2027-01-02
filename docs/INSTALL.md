# Assisted installation

## From first launch to a maintained project

Use an interactive terminal. If you have the source and Node.js 22+,
open the source directory and run `.\start.cmd` on Windows or
`bash ./start.sh` on Linux or WSL2. If the CLI is already on PATH,
run `wcai`. With a source-only installation, substitute
`node /absolute/path/to/cli.js` for `wcai` in the steps below.
If PowerShell blocks the npm-generated `wcai.ps1`, use the matching
`wcai.cmd` launcher from your trusted installation. No execution policy
change is required.

1. Select the language, profile and integrations. An existing profile
   opens the dashboard. Use `wcai configure` to change your choices.
2. Run `wcai install --profile --dry-run`. Confirm that existing tools
   are detected. If an installed tool appears missing, check its launcher
   and PATH in this terminal before approving any installation.
3. If you want the missing packages, review the manager and commands
   in `wcai install --profile --apply`. Declining leaves the plan unapplied.
   After a failure, resolve the reported problem, reopen the terminal if
   necessary and preview again. Detected tools are skipped on retry.
4. Run `wcai doctor --versions` and review the proposed probes. A detected
   launcher alone cannot establish the version, login or service readiness.
5. From a project directory, check `wcai projects`. Register a new
   project once with `wcai init demo` using your chosen ID. Save a
   reviewed summary with `wcai session save` before maintenance.
6. Use `wcai update --check --profile` for selected integrations and
   `wcai update --check` for WCAI itself. Approve metadata queries only
   when ready. An unknown result requires investigation. Updates are
   separate operations. Follow the relevant installation method below.
7. After an upgrade or recovery, check `wcai --version`, `wcai status`
   and `wcai session resume` from the project. Compare the project path,
   vault and reviewed summary with your pre-update record.

Windows and WSL2 use separate environments. Repeat detection within
each one. A tool available in PowerShell may be absent from Ubuntu.

## Check for a newer WCAI release

Run `node cli.js update --check` from the checkout or `wcai update --check`
from a matching linked installation. Review the displayed GitHub address.
Confirm once to compare with the latest stable release. A development
build can be ahead of the published version. The stable release with the
same numeric version supersedes its development build. An unknown result
leaves the installed version untouched. This command checks WCAI only.

## Check installed tools

Use `wcai update --check git` for one package, or `wcai update --check --profile`
for your saved integrations. Replace `wcai` with `node cli.js` in the
checkout. Review the manager paths and arguments. Press Enter to cancel,
or enter `yes` to approve this batch once. Managers can access their
configured sources and write caches. WCAI skips missing launchers and
never starts an installation or upgrade during these checks.

| Manager | Evidence and limits |
| --- | --- |
| WinGet | One exact package ID from the winget source. A missing candidate means no update was listed. |
| npm | A global package record for Codex or Gemini followed by a matching registry result. Linked or missing records stop the registry lookup. |
| APT | Installed and candidate versions from local policy, using [Debian version ordering](https://www.debian.org/doc/debian-policy/ch-controlfields.html#version). The cache may be stale. |
| Homebrew | One installed Ollama formula and a stable version consistent with the outdated flag. |
| Flatpak | Compare the [installed and remote commits](https://docs.flatpak.org/en/latest/flatpak-command-reference.html) for the user installation of Obsidian from Flathub. Different revisions require manual review. |

These are package records. For example, Docker Desktop and the Docker CLI
have separate version numbers. Use `wcai doctor --versions docker` to check
the active CLI. An available update alone gives no compatibility guarantee.
When the manager cannot identify a package, check how it was installed.
Keep existing installations in place until you have reviewed the result.

Cancellation, an unavailable required manager, unsupported launcher or
failed comparison returns a nonzero exit code. Other approved checks can
still finish after a failed comparison. A successful exit can include
available updates, skipped tools and entries managed separately.

## Preview an update

Choose a preview directly. It includes the comparison, so you can skip
the separate check. Each invocation asks before looking up fresh metadata.

| Command | What to review |
| --- | --- |
| `wcai update --preview` | Running and stable WCAI versions, GitHub release page and how to return to the current installation |
| `wcai update --preview docker` | Package source, installed and candidate versions, possible container interruption and manual recovery |
| `wcai update --preview --profile` | One result per selected integration, including skips and cases requiring manual review |

For a newer candidate, review the possible impact and confirm that the
current version can be restored. For WCAI, keep the current checkout or
installation. Back up the profile, project registry and vaults separately.
For managed tools, verify which installer owns the active executable and
whether it still offers the previous version. Different Flatpak commits
require manual review of the revision history.

Impact guidance is specific to the tool. WCAI does not inspect active
workloads or test recovery. A preview never downloads a release artifact,
creates a backup or applies changes.

## Upgrade a global npm package

Use the 1.0.0 CLI in a separate trusted checkout. This flow targets
an existing stable global npm installation of `whitecastle-ai` or
`@openai/codex`. A linked checkout, WinGet installation or standalone
binary must be maintained separately. Check the global npm root and
the active command path first. They can refer to different installations.

1. Keep a working checkout, the previous trusted npm archive and its
   independently verified SHA-256 digest. Back up your private profile,
   project registry and vaults. Finish active sessions.
2. Obtain the new stable npm archive and trusted checksum separately.
   The command accepts a local `.tgz` up to 128 MiB. Do not use a checksum
   calculated only from an untrusted download. Stop if evidence is missing.
3. Run `node cli.js update --apply wcai FILE.tgz SHA256` or
   `node cli.js update --apply codex FILE.tgz SHA256` with the actual
   file path and 64 hexadecimal digits. Review the offline inspection
   commands and confirm. Check the global directory, versions and exact
   commands before confirming replacement. Press Enter to decline.
4. WCAI checks the package manifest and runs its installed entry point
   with `--version`. Confirm the active command resolves to that installation.
   Run `wcai status` in an existing project and inspect its vault.

WCAI installation uses offline npm. Codex may need registry downloads for
platform dependencies. npm manages their integrity. If Codex fails, inspect
the installation and restore the previous trusted package manually.

### Restore an interrupted WCAI upgrade

Wait for npm to exit. Check [stale locks](SECURITY.md) before retrying.
From the separate checkout, run
`node cli.js update --recover wcai OLD.tgz SHA256`. Supply the trusted
archive and digest for the recorded previous version. Verify the destination
and approve both prompts. The recovery record is cleared after successful
version verification. Repeat the project and vault checks. If npm, the
manifest or the journal is damaged, preserve backups and repair manually.

## Transfer preferences

From a private directory outside the package, state and vaults, run
`wcai preferences export portable.json language,integrations`. Select one
field by omitting the other. Copy the new file to the destination privately.
Run `wcai preferences import portable.json` there and review the local plan.
Press Enter to cancel or type `yes` to save. An imported selection replaces
the current list with a custom profile. Linux skips the Windows-only WSL
entry. The destination keeps its local identity and provider. No packages
are installed. Export excludes credentials, projects, paths and notes.

## Recover a project on another computer

This manual procedure covers reviewed project notes, session handoffs and
selected preferences in 1.0.0. Keep the original computer and an independent
backup intact until verification succeeds. Recover source code separately.
Use a private transfer location outside repositories, vaults and WCAI state.
The Markdown and JSON are plaintext. Treat received material as untrusted.

### Prepare the backup

1. In the source project, run `wcai projects`, `wcai session list` and
   `wcai session resume`. Record the project ID, latest reviewed session
   filename and one searchable decision. Pause edits and file sync.
2. In an empty private transfer folder use the preference export above.
   If no integration selection is saved, export just `language`.
3. Under your home directory open `WhitecastleWorkspaces/ID`. Copy only
   reviewed regular Markdown files from `Notes` and `Sessions` into separate
   folders with those names in the transfer folder. Preserve filenames.
   Older vaults use `Notas` and `Sessoes` respectively. If both spellings
   exist, inspect both separately. The legacy name takes precedence for
   each pair. Resolve differences manually before selecting files.
4. Compare the selected files with the originals. Record relative names
   and SHA-256 values separately for verification. Use
   `Get-FileHash -LiteralPath 'file.md' -Algorithm SHA256` in PowerShell
   or `sha256sum -- file.md` on Linux or WSL2 for each selected file.
   Transfer privately and check the received files against this record.
   Stop if any file differs or is missing.

Keep personal notes in `.whitecastle-ai/Knowledge` separate. Do not copy
the entire state directory, registry, provider credentials, indexes,
locks, plugins, links, imports or instruction files into the new profile.
Review custom project pages separately. Re-register document references
against the destination sources if needed.

### Restore without replacing files

1. Install WCAI and complete local setup on the destination. In the
   received folder, inspect `portable.json` and run
   `wcai preferences import portable.json`. Check the plan before saving.
   Run `wcai install --profile --dry-run` to inspect selected tools if
   integrations were transferred. Authentication remains local.
2. Open the destination source directory. Use `wcai projects` to check
   existing mappings. For a new project run `wcai init demo`, replacing
   `demo` with the original ID. **Register before copying any files into
   the destination vault.** If the ID, source or vault already exists,
   stop and verify the mapping. Never delete an existing vault to retry.
   For a verified existing mapping, back up the destination before merging.
3. In the registered vault, create `Notes` if missing and use the existing
   `Sessions` folder. For an older destination use its active legacy folder
   for each pair where present. Copy individual verified files with the
   file manager. Decline all replacements. A restored session can become
   the latest handoff and appear in future context previews.
4. If interrupted, compare each destination file with the recorded hash.
   Skip identical copies. Keep a differing local file and the backup
   separate for manual review. Resume with missing files only. Do not
   rename conflicting sessions just to bypass a collision. Check hashes
   again and verify ownership and access permissions before continuing.

### Verify offline before sharing

In the destination project, run the following with a term from the saved
decision in place of `export`. No provider is needed for these checks.

```sh
wcai projects
wcai memory search export
wcai session resume
wcai context preview export
```

Confirm the new source path, project label, expected session and decision.
Memory search can also show separately labelled global matches. Automatic
context must exclude global notes and imports. If the wrong handoff appears,
check filenames, active folders and `wcai context explain export` before
sharing. To continue with another configured provider, use
`wcai chat --provider codex` or another supported provider. Inspect the
actual preview for that invocation and approve only the intended context.
Keep the backup until this review is complete.

## First launch from source

Use a trusted checkout or extract a reviewed source archive into a new
folder. These launchers belong to the 1.0.0 source. They are
absent from 0.5.0. Open a terminal in the folder containing `cli.js`.

| Platform | Start or resume |
| --- | --- |
| Windows 11, PowerShell or Command Prompt | `.\start.cmd` |
| Linux or Ubuntu inside WSL2 | `bash ./start.sh` |

If Git is already available, the following commands combine download
and first launch from the 1.0.0 tag. Use a parent folder
without an existing `whitecastle-ai` directory.

Windows PowerShell

```powershell
git clone --depth 1 --branch v1.0.0 https://github.com/WhitecastlePT/whitecastle-ai.git whitecastle-ai; if ($LASTEXITCODE -eq 0) { .\whitecastle-ai\start.cmd }
```

Linux and WSL2

```bash
git clone --depth 1 --branch v1.0.0 https://github.com/WhitecastlePT/whitecastle-ai.git whitecastle-ai && bash ./whitecastle-ai/start.sh
```

The launcher checks Node.js before loading the CLI. If the check fails,
obtain a stable Node.js 22 or newer with npm from the
[Node.js download page](https://nodejs.org/en/download) for your system.
In WSL2 use the Linux distribution's own runtime. Reopen the terminal,
check `node --version` and retry the launcher from the source folder.
If several versions exist, check PATH order. No launcher downloads a
runtime, changes PATH or requires administrator privileges.

The notebook works without npm. If npm is missing, unsupported or fails
its version check, repair it through the matching Node.js distribution
before using npm packages. Reopen the terminal and review the command
shown by `node cli.js doctor --versions npm` before approving a check.

First interactive launch asks for preferences and previews the selected
tools. Later launches show the dashboard. With CI set or redirected input
or output, the CLI shows status without creating a profile. To work in
another folder, invoke `node /absolute/path/to/cli.js` there. For example,
run `node /absolute/path/to/cli.js init demo` in your project once.

## Preview and apply a saved profile

The 1.0.0 build shows a read-only plan after interactive setup
or configuration. To repeat the preview without saving preferences, run
`wcai install --profile --dry-run`. From the checkout, use
`node cli.js install --profile --dry-run`.

The preview uses the saved integration list, including any edits to the
profile defaults. An empty list produces no proposed installations. With
no list, including older name-only profiles, run `wcai setup` to choose
integrations. Unknown IDs are skipped. npm and Windows WSL are detection-only
entries. A selected tool may also need a manager such as npm.

The preview reports detected files and proposed commands for missing tools.
It does not check versions or launch anything. Manager paths can include
your home directory. Keep the output private.

To install missing tools, run `wcai install --profile --apply` in a terminal.
WCAI reads the current selection again. Review the required managers and
the commands for selected integrations before approving. Only the displayed
actions with available managers can run. Enter, refusal, EOF, CI or redirected
input cannot approve the plan. Profile mode requires exactly one of
`--dry-run`, `--check-sources` or `--apply`. A tool name or `missing` cannot be combined with it.

An incomplete plan returns a nonzero status on apply, even if some tools
were installed. Check unsupported entries and missing managers manually.
If a manager fails, execution stops. After resolving the cause, refresh
PATH and preview again. A new approved run skips detected tools. A supported
launcher is required for verification. A separate version check can help
identify incompatible installations. WCAI never upgrades them in this flow.

## Check sources before installing

Run `wcai install --profile --check-sources` to review the package queries
for missing selections. Check the executable paths and package IDs in
the terminal. Approval runs those queries once. It grants no permission
to install anything. Refusal, EOF, CI or redirected streams prevent queries.
An empty selection or a profile with all tools detected needs no query.

| Manager | Evidence from a successful query |
| --- | --- |
| WinGet | Exact package ID in the listing from the winget source |
| npm | Expected package name and version from `npm view` |
| APT | Candidate in the local `apt-cache policy` output, which may be stale |
| [Flatpak](https://docs.flatpak.org/en/latest/flatpak-command-reference.html) | App reference from the user's Flathub remote |
| [Homebrew](https://docs.brew.sh/Manpage) | Matching formula with a stable version |

Managers may use their own configuration, credentials, network and
caches. WCAI does not refresh APT indexes or accept source agreements.
A listing cannot establish current connectivity, permissions, package
integrity or installability. Review the manager and source configuration
if a result is unknown. A failed or unrecognized query, missing candidate,
incomplete plan or declined prompt returns a nonzero status. Independent
queries continue after individual failures. Installation always requires
its own fresh plan and approval.

## All tools or one named tool

`wcai install --dry-run` reports local evidence, fixed commands and manager
availability. `wcai install` and `wcai install missing` consider all nine tools.
Choose one with `wcai install codex` or preview it with
`wcai install codex --dry-run`. Setup profile selections do not restrict this list.

The dashboard's missing list covers the same nine tools. A detected file
is evidence of an installation. An available command has a supported launch
path. Neither proves the tool is operational. A broken shim, a disabled
alias or a missing login can still prevent use. Setup, plain `doctor` and
installation previews never launch tools to check their health.

## Check installed versions

Use `wcai doctor --versions` for the saved list or specify one tool, for
example `wcai doctor --versions git`. The running Node.js version is checked
against the package requirement without starting another process. Review
the exact commands on stderr. Only an affirmative terminal response starts
the listed checks. CI and redirected streams cannot approve them.

Supported checks cover Git, GitHub CLI, npm, Codex, Claude Code, Gemini CLI,
Python, Docker and Windows WinGet where a supported launcher exists. Obsidian,
Ollama and WSL remain detection-only. A missing command, failure or unfamiliar
banner supplies no version. Matching a [provider reference](PROVIDERS.md)
only identifies a previously checked CLI version. Both Python installation
recipes target Python 3. Python 2 needs manual attention. Future Python
majors have unknown profile compatibility.

Use `wcai doctor --versions git --min 2.40.0` to compare a named tool to
your own minimum. Supply three numeric fields. The comparison ignores the
Git for Windows build suffix. The result is informational, applies once
and never authorizes or triggers an upgrade. Without a known requirement,
compatibility stays unknown. Authentication, update availability and model
readiness remain unchecked.

Read the result in stages. A detected file may have no supported launcher.
A supported launcher can still fail its check. `CLI responded` means that
the approved version command succeeded with a recognized banner. A failed
command or unfamiliar banner leaves the runtime unverified. Check the
installation and PATH before retrying. Verify sign-in through the native
tool separately. This check neither tests model access nor contacts the
Docker daemon on purpose. Native tools may have their own network behavior.

### Windows discovery

After WinGet finishes, the installing terminal can still have its old
PATH. WCAI also checks the standard per-user Ollama and Python 3.13 folders
under LocalAppData and the Docker Desktop CLI under Program Files. Each
fallback applies only to its own tool. The npm launcher for Gemini CLI must
have the expected adjacent `@google/gemini-cli/bundle/gemini.js` entry.
If verification fails, reopen PowerShell and repeat
`node cli.js install --profile --dry-run` from the source directory.
Review the remaining packages before approving another run.

WCAI searches absolute local PATH entries in order, then checks
`%LOCALAPPDATA%\Microsoft\WindowsApps`. Quoted directories and mixed-case
PATHEXT entries are supported. A WinGet App Execution Alias can launch
even when following its protected package target returns EACCES. WCAI
inspects the link metadata and passes the original alias path to Windows.
It ignores Store redirects to the Python installer. If a manager is missing,
compare `wcai doctor` with `Get-Command winget -All` and check your Windows
App Execution Aliases settings. Only run `winget --version` after confirming
the resolved path is trusted.

### Packages

| Tool | Windows | Linux and WSL2 |
| --- | --- | --- |
| git | WinGet Git.Git | APT git |
| gh | WinGet GitHub.cli | APT gh |
| claude | WinGet Anthropic.ClaudeCode | APT claude-code |
| codex | npm @openai/codex | npm @openai/codex |
| gemini | npm @google/gemini-cli | npm @google/gemini-cli |
| ollama | WinGet Ollama.Ollama | Homebrew ollama |
| obsidian | WinGet Obsidian.Obsidian | User Flatpak md.obsidian.Obsidian |
| python | WinGet Python.Python.3.13 | APT python3 |
| docker | WinGet Docker.DockerDesktop | APT docker.io |

A terminal confirmation approves only displayed, available commands.
Review the paths, package sources and any native prompts. WCAI runs managers
from the OS home directory without a shell or sudo. System packages may
require permissions you already have or an OS approval dialog. WCAI does
not add repositories, install managers or download shell scripts. Use
trusted package sources. The managers and installers can change the system,
install dependencies or run package code. npm uses its public registry with
lifecycle scripts disabled. Some tools may require additional setup.

[WinGet](https://learn.microsoft.com/en-us/windows/package-manager/winget/install)
uses exact IDs and skips upgrades. [APT](https://manpages.ubuntu.com/manpages/noble/en/man8/apt-get.8.html)
refuses removals and skips direct upgrades. Availability depends on configured
repositories. Linux Claude needs the [Anthropic repository](https://code.claude.com/docs/en/setup),
Ollama needs [Homebrew](https://formulae.brew.sh/formula/ollama) and the
Obsidian recipe needs a user Flathub remote. Other platforms have no recipes.
The macOS URI launcher is best effort. The supported targets for this release
are Windows 11, Linux and WSL2.

Detected tools are skipped. Missing managers cause an incomplete plan and
nonzero status outside dry runs. A failed command or missing executable
after installation stops the batch. Check the manager output, refresh PATH
and run `wcai doctor`. Detection cannot verify login, a running daemon,
the correct binary version or a registered desktop application. No automatic
rollback or removal runs.
