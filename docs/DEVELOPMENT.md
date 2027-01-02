# Development

Use Node.js 22+ with npm. Run `node cli.js --help` or `npm test` from the
checkout. Both npm binaries point to cli.js. Update package.json's files list
when adding runtime modules. Version output reads the package metadata.

Tests use node:test, spawn Node directly and override HOME and USERPROFILE for
child processes. Use fs.mkdtempSync under os.tmpdir and clean up only your own
fixture. Never point a fixture at an existing profile. Use path.join, argument
arrays and UTF-8. Exercise spaces, accents, junctions and reserved device names.
Use `testEnv` in fixtures.js to allow only the disposable profile, controlled
PATH and required platform settings. Node needs SystemRoot at startup on
Windows. Simulate a missing value after startup in an isolated child.

| Suite | Coverage |
| --- | --- |
| cli.test.js | Existing commands, scoping, language and nested projects |
| vault.test.js | Creation, legacy entry point, links and preservation |
| migrate.test.js | Preview, changed plans, deduplication and private paths |
| onboarding.test.js | Self-registration, setup, providers, color and exclusions |
| diagnostics.test.js | Windows App Execution Alias metadata, protected targets, PATHEXT order and unsupported launchers |
| assistant.test.js | Synthetic provider processes, cancellation, consent, handoffs, locking, dashboard, installation, Linux terminal and Windows and Linux URI behavior |
| redaction.test.js | Credential, filename and control character screening |
| context.test.js | Context byte limits, file size boundaries and ranking ties |
| updates.test.js | Synthetic GitHub responses, package queries and manager-specific comparison rules |

GitHub Actions runs npm test and a package dry run on Windows and Ubuntu with
Node 22, 24 and 26. Check `npm pack --dry-run --ignore-scripts` against the
allowlist. The repository keeps the full diagram and an empty pilot template
in `docs/pilot.csv`. Both stay outside the package. Save filled copies and
pseudoterminal recordings in private storage outside the checkout.
A Linux runner does not exercise WSL mount semantics. For manual verification
use a disposable OS account or isolated shell with both home variables set to
an empty temporary directory. In a real terminal with CI unset, run the CLI
without arguments, choose a profile, then repeat to confirm the dashboard. Interrupt
configure before the last answer and verify the profile stays unchanged.
On WSL2 repeat with a project on the Linux filesystem and on a mounted drive.
Check that a Windows system tree is refused. Keep private storage off shared drives.

## Recover a WCAI development session

Work from the checkout root so `node cli.js` uses this revision. A global
installation can point elsewhere. Codex starts with the repository's
[AGENTS.md](../AGENTS.md). Claude Code uses [CLAUDE.md](../CLAUDE.md),
which imports AGENTS.md. Read the shared file directly if needed. The
generated instructions and Claude skills inside a private vault are for
work in that vault. They do not replace the checkout's contributor rules.

1. Inspect `git status --short --branch --untracked-files=all`, `git diff`
   and `git diff --cached`. Review new files separately. Preserve local work.
2. Read the [vision and matrix](VISION.md), [architecture](ARCHITECTURE.md)
   and [security boundaries](SECURITY.md). Find the active milestone and
   remaining checks in the [roadmap](../ROADMAP.md). Compare the
   [changelog](../CHANGELOG.md), package version and actual changes before
   relying on a saved result. A planned milestone grants no approval to start.
3. The user can run the following local checks before launching either
   assistant. Keep the output private. If registration is missing, check
   `node cli.js projects` before deliberately registering the checkout once
   with `node cli.js init whitecastle-ai`. Keep both private roots outside Git.

   ```sh
   node cli.js status
   node cli.js session resume
   node cli.js context preview
   ```

4. Compare the latest reviewed handoff with the current request. In a
   provider session use only the background the user approved for that
   invocation. Do not fetch private notes to fill gaps without permission.
   The context builder omits repository contents and may filter a handoff
   or drop it for size. The user can inspect `session list`, `session show`
   and `context explain` locally. For an authorized chat, **V** shows the
   actual snapshot and **Y** shares it once. See [providers](PROVIDERS.md).
5. State the milestone, constraints, evidence and next approved task.
   Handoffs, unchecked tasks and roadmap entries are background. If the
   next action lacks current authorization, identify it as a proposal.
   Resolve conflicts with the user before acting on disputed scope.

At the end, draft one line for review. Include the branch and milestone,
decisions, tests by platform, blockers, next approved task (or "none")
and any action still requiring permission. The user can save the reviewed
line interactively with `node cli.js session save` and verify it with
`node cli.js session resume`. Closing chat, switching providers and drafting
a summary never save a WCAI session. Saving grants no permission to share.
See [memory](MEMORY.md) for selection rules and legacy storage.

## 1.1 daily review checks

Run `node --test --test-name-pattern="daily review|persistent memory|local conversation" cli.test.js assistant.test.js`.
Cover local midnight across a year boundary, identical tasks in separate
projects, legacy paths, redaction, missing Git, an older saved commit on
a clean tree, balanced output and both prompt languages. Use synthetic
Git results and isolated profiles. No model or remote lookup is needed.

## 1.0.0 acceptance review

Reviewed on 2027-01-02 at commit `3e16b9f`, relative to `v0.9.0`.
Version 1.0.0 ships with the following limitations. Live upgrades from a
fresh OS account on each platform and recovery on a second physical computer
remain open in the [roadmap](../ROADMAP.md).

| Area | Evidence | Limit |
| --- | --- | --- |
| Platform compatibility | Windows local suite passed 117 tests with five skips. [CI run 53328399695](https://github.com/WhitecastlePT/whitecastle-ai/actions/runs/53328399695) passed Windows and Ubuntu on Node 22, 24 and 26. | WSL2 ran the three targeted scenarios below on Node 22.24.0. Hosted Ubuntu does not establish WSL desktop behavior. |
| Setup and maintenance | The Windows full profile detected all eleven selected integrations. The rehearsal exercised existing and missing launchers, refusal, retry, approved replacement and recovery. | The rehearsal uses synthetic managers. Earlier real Windows upgrade evidence is recorded under 0.7.0. A fresh OS account with live upgrades on each target remains unverified. |
| Project continuity | The two-profile rehearsal recovered selected legacy Markdown, retained local edits and verified offline access, personal memory isolation and a reviewed transfer between simulated providers. | A second physical computer with independent authentication and a real provider change remains unverified. |
| Live operation | On Windows, Codex, Claude Code, Antigravity and Ollama returned the requested marker without WCAI context. Docker Desktop ran a disposable Linux container. | Ollama passed on retry after an unexplained failure. Gemini CLI responded to a version probe only. No new Obsidian GUI acceptance was performed. |
| Documentation | The [installation guide](INSTALL.md) covers initial setup, manager limits, interrupted upgrades, legacy folders, collision handling and offline verification. | Check version-specific instructions, archive contents and digests against the actual release build before publishing. |

No release-critical regression was identified in the reviewed changes.
The workflow prompt change limits conclusions from aggregate Git status.
The local conversation explains where to run workflow commands. Neither
change grants new access to repository contents or providers.

The [release page](https://github.com/WhitecastlePT/whitecastle-ai/releases/tag/v1.0.0)
contains the archive and SHA-256 checksum. Review the installation method
and backup requirements before changing an existing environment.

## 1.0.0 environment rehearsal

Run `node --test --test-name-pattern="verified npm upgrades|profile retry|manual recovery moves" assistant.test.js recovery.test.js`.
The upgrade scenario begins without a saved profile. A simulated terminal
selects one existing launcher and one missing package. Compare first launch
with dry run, decline installation, approve it once and verify a repeat
does no work. Require separate approval for npm version queries. Preserve
the configured profile and existing launcher. Open the reviewed handoff
through the simulated global CLI before interruption, after restoring
the previous version and after the successful upgrade.

The WSL2 rehearsal used Ubuntu and temporary Node.js 22.24.0 with the
checkout on a mounted Windows volume. All three scenarios passed. The
fixtures simulate package operations and release metadata. This evidence
does not cover a new OS account, live updates or graphical integration.

## 1.0.0 manual recovery rehearsal

Run `node --test recovery.test.js`.
Two disposable homes exercise the [transfer procedure](INSTALL.md) with
legacy source folders, current destination folders and synthetic Claude
and Codex executables. The test copies selected files exclusively, edits
a partial restore, verifies collision handling and compares resumed context
with the approved request. File copies simulate operator actions. This
does not validate physical media, a second computer or real authentication.

## 0.9.0 workflow checks

Run `node --test --test-name-pattern="plugin API" assistant.test.js`.
The disposable profile checks unsupported manifests, path rejection,
project isolation, noninteractive refusal, each denied capability and
successful brief and recall execution. Git access is denied before launch.

Run `node --test --test-name-pattern="agent workflow" assistant.test.js`.
Check MCP refusal, invalid tool names, path arguments, repeated calls
and repository failure. On POSIX a synthetic Git executable exercises
aggregate status transfer and removal. For a manual Windows check, run
`wcai workflow run reviewer --tool git_status --task "Review counts"`
in a trusted registered repository. Approve Git, verify the counts and
decline the model request. Expect exit code 1 before the reviewer starts.
The synthetic Ollama fixture compares actual messages with previews and
checks refusal before the first or second role, handoff removal, unsafe
output, project note isolation and preservation of the preferred provider.
An injected SIGINT during a model request must stop the client with exit
code 130 and prevent later requests.

On Windows, a real local architect and reviewer completed an export-format
comparison. The reviewer cited two excerpts from the approved architect
answer and identified missing evidence. It did not honor a one-sentence
limit. This check covers transfer and attribution, not response quality.

Run `node --test --test-name-pattern="ordered workflows" assistant.test.js`.
Verify current-project scope, preview without note output, invalid plans,
redirection, refusal at the second prompt, EOF, ordered results and a Git
failure before a later step. The fixture uses no real provider or Git tool.

## 0.8.0 checks

### Isolated acceptance on 2027-01-02

At commit `5a6caa3`, a disposable Linux container ran Ollama 0.40.26
and Node 22.24.0 with the WCAI distribution files. The initial inventory
was empty. An approved `wcai ollama pull smollm2:135m` verified the local
model. After disconnecting the Docker bridge, /proc/net/dev listed only
loopback. Repeating the pull skipped the download. Three synthetic
`ask --provider ollama --model smollm2:135m --no-context` requests returned
responses offline. The model gave an incorrect sum and failed an exact
repetition instruction. This demonstrates disconnected execution only.
Do not treat this fixture as a recommendation for engineering work.

On Windows, Gemini CLI 0.74.1 returned code 41 in a disposable working
directory before answering a synthetic question. Authentication remains
unverified for Gemini CLI. No account stores were inspected.

On Windows, Antigravity CLI 1.6.7 returned a successful login status and
answered a synthetic no-context request with WCAI_OK in an empty directory.
The installed CLI warned that disabling slash expansion overrides plan mode.
It also rejected the unsandboxed rule. The final session-only deny rules
use command, file, URL and MCP actions. The repeat request exited 0 without
warnings. This checks argument compatibility and authenticated inference,
not independent enforcement of every rule. Interactive chat and sharing
remain covered by synthetic tests.

Run `node --test --test-name-pattern=Ollama assistant.test.js` for synthetic
inventory, refusal, duplicate detection, approval and inference checks.
For manual acceptance use a disposable service with an empty model store.
Approve a small tagged library model in a terminal and repeat the command
to check duplicate suppression. Isolate both WCAI and Ollama from external
networks, keeping only loopback. Verify the selected model can answer a
synthetic question with `--no-context`. Keep the personal vault and native
authentication directories outside the test environment.

Run `node --test --test-name-pattern=recall assistant.test.js`.
Verify current, named and all-project scopes, accent handling, source
locations, ranking, legacy folders and filtered files. Reuse an issue
label in two projects and confirm that links never cross the boundary.
Check that context preview stays identical and no index is created.

Run `node --test --test-name-pattern="document selection|document access|document changes" assistant.test.js`.
Compare the final reviewed snapshot with synthetic Codex and Claude input.
Change files and revoke references while the prompt is open. Verify
removal, rejection of unattended sharing and both excerpt limits.

Run `node --test --test-name-pattern="project index|index imports" assistant.test.js`.
Use disposable vaults with duplicate snapshots, stale documents, blocked
content and links. Confirm a failed rebuild preserves the prior database,
the original search remains available and context output stays unchanged.

### Retrieval evaluation

From the source checkout, run `node experiments/retrieval.js --details`
with built-in SQLite FTS5. The experiment creates a disposable project,
uses the real CLI for lexical queries and removes the project afterwards.
It uses no network, external model, existing profile or imported text.
The experiment is outside the runtime package.

The fixture has 12 English Markdown notes and 25 queries. Nineteen queries
have one expected answer each. Three target a note reached through an
overview. Six have no answer. The first two metrics count queries where
the expected note appears first or within the first three results. The
last column counts unanswered queries that returned any result.

| Method | First | First three | False positives |
| --- | --- | --- | --- |
| SQLite FTS5 | 6/19 | 6/19 | 0/6 |
| FTS5 plus direct links | 6/19 | 9/19 | 0/6 |
| FTS5 with vector fallback | 13/19 | 14/19 | 5/6 |
| Fallback plus direct links | 13/19 | 17/19 | 5/6 |
| Same, requiring every query word in the vector vocabulary | 11/19 | 15/19 | 2/6 |

The graph follows one outgoing wiki link hop from the initial results,
keeps their order and appends unique in-project targets. The experiment
uses only fixture note IDs. The vector fallback runs only on empty lexical
results. It sums word co-occurrence counts learned from 20 short English
sentences, normalizes each vector and retains cosine similarities of at
least 0.5. The last variant disables fallback for incomplete vocabulary.

For example, the fallback matched “recover database” to a note about
restoring a database. It also suggested that same note for “database
licensing”, which the project never discusses. The vocabulary check
removed that false positive but still matched “database authentication”.
Neither Portuguese query found the corresponding English note.

Keep FTS5 as the default and leave automated context unchanged. Direct
links are worth evaluating as explicitly requested navigation. They
improved coverage on the three link cases without improving first place.
The tiny handcrafted corpus and deliberately related training vocabulary
cannot establish performance on real vaults or pretrained multilingual
models. Before considering automatic vector retrieval, repeat on held-out
multilingual queries, include ambiguous and absent answers, and verify
scope, source revocation and filtering before any result is shared.

## 0.7.0 acceptance

Run `node --test updates.test.js` with synthetic HTTP responses. Verify
that invalid arguments, refusal, EOF, CI and redirected streams make
no network request. Cover numeric version ordering, development builds,
invalid releases, network failures and the response size limit.

Run `node --test --test-name-pattern="tool update" assistant.test.js`
to check the preview against actual arguments to a synthetic npm executable.
Cover refusal, missing launchers, partial failures, private output, unchanged
profile data and suppression of remote queries for unmatched npm records.
Parser fixtures alone do not verify live manager output on either platform.

Include `--preview` coverage with `node --test updates.test.js assistant.test.js`.
Verify a single approved lookup per target, ignored remote links, unchanged
profile data, refusal and partial failures. Check guidance for each supported
package and ensure current, newer and unknown installations have no proposed
upgrade. Flatpak revision differences require manual review.

The portable preferences test uses two independent disposable homes.
The upgrade test simulates global npm metadata, installation and an
interruption after the old manifest disappears. It exercises separate
prompts, invalid hashes, version probes, prior-version recovery and
reopening a registered project. The installed fixture reuses the checkout
runtime with synthetic manifest versions. No published release, actual
installer or live provider runs in that test.

For final manual acceptance, use separate approved global npm installations
and independently trusted archives. Follow [installation](INSTALL.md).
Verify decline, successful replacement, interrupted recovery, project
access and a repeat check on a current machine. Test preference transfer
between machines. Record real results separately from fixture evidence.

### Compatibility evidence for 6796b22

On Windows, the package files from tags v0.5.0 and v0.6.0 and the
0.7.0-dev.0 checkout passed offline npm packing and integrity inspection.
Their packages contained 29, 36 and 40 files respectively. A disposable
project created with 0.5.0 opened in 0.6.0 and the development CLI, then
in both earlier versions again. All 19 compared profile, registry and
vault files remained byte-identical. This exercised the actual source
versions without replacing a global installation.

The Windows transfer fixture captures a synthetic export from that
development build. The Windows test verifies export contents. Ubuntu
imports the captured data, excludes WSL, resolves Linux managers and
keeps the destination identity. This covers the platform boundary in CI.

### Manual acceptance with the ae66a58 updater

On Windows, a disposable npm prefix hosted real packages. WCAI archives
were packed offline from the v0.5.0 and v0.6.0 tags. Codex archives were
checked against npm registry integrity metadata. Neither upgrade changed
its installed version when declined at the replacement prompt.

- Stopping the updater after journal creation left 0.5.0 installed. After
  checking for active processes and moving the empty stale lock aside,
  recovery from a separate checkout verified 0.5.0 and cleared the journal.
  The next upgrade verified 0.6.0. Project status resolved the original
  vault and all 19 compared files remained byte-identical. The real stop
  preceded package replacement. The missing-manifest case remains synthetic.
- Codex upgraded from 0.179.0 to 0.180.0. Its version probe warned about
  helper aliases under a temporary home. No model or login was exercised.
  Repeating both archive comparisons yielded current. The npm check
  reported 0.180.0 as current. GitHub returned 0.6.0 as latest stable,
  behind the running 0.7.0-dev.0 checkout. No stable 0.7.0 was installed.
- A Windows export imported into Ubuntu WSL2 using temporary Node 22.16.0
  had matching SHA-256 digests on both sides. The destination retained
  its name, adopted pt-PT, skipped WSL, detected Git and flagged missing
  npm for Codex. The preview installed nothing. This used one physical
  computer. Independent hardware acceptance remains open.

## 0.6.0 acceptance

On Windows 11 the Full profile installed missing tools, then a repeat
run exited successfully with no changes. The global CLI resolved to the
checkout. All eight supported version probes in the profile responded.
Codex and Claude reported signed-in sessions through their native status
commands. The local Docker engine reported 29.10.2 and Ollama 0.40.26
answered the version and model inventory queries with no models installed.
No inference was requested. Clean-machine acceptance was waived for this
release. Hosted Ubuntu testing does not validate WSL2 desktop integration.

### Regression checks

Run the platform launcher from the packaged file list with an isolated
PATH. Check missing Node.js and a simulated old version, then start with
only the test runtime available. Verify CI status, interactive setup,
unchanged profile on repeat, registration, note search and session recovery.
Keep both launcher checks aligned with `engines.node`.

In a disposable home with synthetic tools, compare interactive setup with
`node cli.js install --profile --dry-run`. Exercise the five profile cases
in the [roadmap](../ROADMAP.md). Check that an absent selection prompts
for setup, an explicit empty list stays empty and neither preview launches
a manager. Check that the standalone preview leaves the profile unchanged.
For `doctor --versions`, use synthetic launchers to check denial, redirection,
exact arguments, failed probes and suppression of raw output.
Check numeric minimums and unknown versions separately. Test profile apply
with a synthetic manager that fails on the second package. On retry only
the missing package should run. Never use a real installer in these tests.
For `install --profile --check-sources`, verify the package IDs against
the installation recipes. Use synthetic metadata to cover refusal,
redirection, unsupported tools, missing managers, failures, excessive
output and a missing APT candidate. Check that the exact approved query
runs and that raw output stays private.

Check the [provider JSON schema](PROVIDERS.md) with an isolated PATH.
Exercise both adapters with synthetic executables. Deny preference writes,
launch and sharing independently. Verify UTF-8 byte counts, pre-launch
and active cancellation, listener cleanup and native exit codes.

Inject failures at vault publication, registry replacement and note
publication in a disposable home. Retry the original registration and
verify that edited notes survive. Check refusal for a different source
folder, a replaced vault or missing files. Both entry points must respect
the same creation and session locks. Keep earlier vault layouts readable.

## 0.5.0 acceptance

Use an isolated home, a disposable Git project and a trusted PATH. Run
`npm test` and `npm pack --dry-run --ignore-scripts`. The Linux terminal
test uses /usr/bin/script when present. Windows tests simulate terminal
flags over isolated streams. Check Ctrl+C manually in a Windows console for
both chat and ask. An injected control byte in a pseudoterminal can reach
a raw-mode reader without generating a console signal for a child reading
a pipe. WCAI leaves Windows console interrupts to the foreground group.

1. Run setup with a synthetic name and language. Register the project, save
   a note and inspect the dashboard from a nested directory.
2. Save two summaries. Compare session list, show, resume and context preview.
   Register a second project and check that its preview omits the first.
3. Run `wcai install --dry-run`. Confirm no package manager starts.
   On Windows with a known WinGet installation, compare its alias path
   with the plan. Check `dashboard --ascii --no-color` in a narrow terminal.
   With synthetic providers verify V then N, V then Y, W, Enter and EOF.
   Confirm the viewed snapshot matches the received context exactly.
4. Verify provider arguments against local CLI help and record the date,
   platform and versions. With separate explicit approval for real calls, follow the
   [cross-provider example](../README.md). Check refusal, Ctrl+C, a one-time
   override and redirected output. Confirm the saved preference afterward.
5. On a desktop with Obsidian, register the disposable vault once. Review
   paths before granting any third-party access. Focus another window and
   run `wcai vault open`. Verify that the expected vault gains focus and
   Windows does not open Documents. Repeat with a second registered folder
   of the same name and check that the correct `Project.md` appears.
   Keep desktop launches manual. Automated tests substitute a Node process
   for Windows PowerShell and simulate missing registration and launch errors.
