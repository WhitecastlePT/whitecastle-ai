# Provider execution

The local conversation launched by `wcai` treats ordinary input as local
queries. Type `/chat` to finish that loop and enter the standard native
chat review. Select one project with `/use ID` to launch at its source root.
Use V to inspect the proposed context, Y to share it once, W to continue
without context or N to cancel. Enter the actual question in native chat.

Run `wcai providers` for the registry, `wcai provider detect` for file
presence and `wcai provider status` for the saved preference. Neither
detection nor switching authenticates or starts a provider. Sign in
through the provider's own CLI before using WCAI.

| ID | Interactive chat | Single request |
| --- | --- | --- |
| codex | codex with optional initial prompt | codex exec - |
| claude | claude with optional initial prompt | claude --print |
| ollama | Local chat over loopback HTTP | Local chat API with one user turn |
| gemini | gemini with optional --prompt-interactive | gemini --prompt with fixed suffix and user text on stdin |
| antigravity | agy with optional --prompt-interactive | agy with stream-json input and output |
| openai-compatible | In-memory API chat | Single Chat Completions request |
| local | Preference only | Planned |

### Google Antigravity CLI

Google [retired consumer Google sign-in for Gemini CLI](https://developers.google.com/gemini-code-assist/docs/deprecations/code-assist-individuals).
Use the [official CLI installation guide](https://antigravity.google/docs/getting-started/?tab=cli)
for the separate Antigravity CLI. WCAI discovers `agy` on PATH and also
checks `%LOCALAPPDATA%\agy\bin\agy.exe` on Windows. The desktop editor
alone is insufficient. Use a Linux-native installation in WSL.

Run `wcai antigravity login` in a terminal and sign in with Google.
`wcai antigravity status` runs `agy login --status`. Use
`wcai antigravity usage` to see the CLI's own quota report. These explicit
actions inherit the terminal and never attach WCAI background. Ordinary
provider discovery remains passive.

Version 1.6.7 help was checked on Windows. Start with
`wcai ask --provider antigravity --no-context "Reply only WCAI_OK"`.
The [headless protocol](https://antigravity.google/docs/cli/headless/)
receives one user event on stdin with slash expansion disabled. CLI 1.6.7
ignores plan mode with that flag. WCAI supplies session-only
[deny rules](https://antigravity.google/docs/permissions/?tab=cli) for
files, commands, URLs and MCP.
WCAI accepts one successful result within 8 MiB of event output.
Native stderr remains visible. For `wcai chat --provider antigravity`,
approve a reviewed initial prompt or choose W to open a bare terminal.
Use `wcai switch antigravity` only to make the selection persistent.

### Gemini and OpenAI-compatible endpoints

Gemini CLI 0.74.1 help was checked locally. Sign in through Gemini first.
Use `wcai ask --provider gemini --no-context "Hello"` for a single request.
For interactive use, `wcai chat --provider gemini` retains native approvals.
The fixed prompt suffix asks Gemini to answer the preceding stdin request.

For a compatible service set WCAI_COMPAT_BASE_URL to its trusted base,
including the API prefix. WCAI appends /chat/completions. Use HTTPS
or HTTP on 127.0.0.1. Set WCAI_COMPAT_MODEL or supply `--model NAME`.
For authentication supply WCAI_COMPAT_API_KEY through the environment.
Never put credentials in the URL or in shell history. The following
PowerShell example assumes a compatible local server and no API key.

```powershell
$env:WCAI_COMPAT_BASE_URL = 'http://127.0.0.1:11434/v1'
$env:WCAI_COMPAT_MODEL = 'installed-model-name'
wcai ask --provider openai-compatible --no-context "Hello"
```

Replace the example model name. Compatible endpoints accept non-streaming
text messages only and share the Ollama chat limits below. No automatic
model discovery, retry, tool execution or redirection is supported.
Use `wcai switch gemini` or `wcai switch openai-compatible` to persist a
preference. API configuration remains external to the profile.

### Local Ollama

`wcai ollama pull model:tag` requests a missing lowercase library tag
from the local service. WCAI checks the inventory before and after the
approval prompt. Only an interactive yes starts a transfer. The service
can contact the registry and consume several GB. The client waits up to
30 minutes. Interruption may leave the service downloading. Check the
inventory before retrying. WCAI never replaces an existing tag on purpose.
After a successful response WCAI checks for a supported local model.
Selection and provider preferences remain separate.

### Quotas

WCAI does not infer account quotas from model lists, token estimates or
failed requests. Antigravity offers an explicit native usage command.
Check other providers directly.
WCAI never reads native authentication stores to obtain usage.

### Local requests

Start a trusted Ollama service on 127.0.0.1 port 11434. Run `wcai ollama list`
to query supported installed GGUF models. Use `wcai ollama use NAME` with
the exact name including the tag. This saves only the model selection.
`wcai switch ollama` sets the provider preference separately. For a single
invocation use `wcai ask --provider ollama --model NAME --no-context "Hello"`
or `wcai chat --provider ollama --model NAME`. Use a terminal outside CI
for chat. Exit with an empty line or `/exit`. No model is downloaded.

The inventory timeout is five seconds and each non-streaming response
has a three-minute timeout and a 4 MiB limit. Chat accepts up to 30 turns,
16,000 characters per input and 128 KiB of message text before a request.
The CLI discovery field reports executable presence independently of
service availability. Ollama uses the `loopback` transport for both modes.

For 0.6.0, local help was verified on Windows 11 on 2027-01-01 with
Codex CLI 0.180.0 and Claude Code 2.1.358. Recheck
`codex --help`, `codex exec --help` and `claude --help` before each release
and after upgrades. Record the date, platform and versions in acceptance notes.
See the [Codex CLI reference](https://developers.openai.com/codex/cli/reference/)
and [Claude CLI reference](https://code.claude.com/docs/en/cli-reference).
Claude print mode skips workspace trust prompts. Use trusted folders only.
Codex can refuse execution outside a trusted Git repository. WCAI leaves
that check and the provider's other permission controls in place.

## Choosing the destination

```sh
wcai switch codex
wcai chat
wcai chat --provider claude --no-context
wcai ask --provider codex "Review the test plan"
wcai ask --provider claude --no-context "Explain CSV quoting"
```

`switch` uses the same profile field as `provider use`. A one-time override
leaves the preference unchanged. Missing, unknown and planned adapters fail
without trying another provider. Use `--` before a question beginning with
two dashes. WCAI parses options only until the first question word or
`--`. Later arguments, including `--no-color` and `--share-context`, are
literal text. Arguments are joined with one space. Quote the whole question
to preserve exact whitespace. WCAI does not forward arbitrary native flags.
To use the previous task, save a reviewed summary with
`wcai session save`, switch providers and check `wcai context preview`.
WCAI has no access to private conversation history.

## Selected documents in 0.8.0 development

Inside a registered project, use paths relative to its source root, even
from a subdirectory. Save a reference for reuse or attach a file to one
invocation. Select up to four distinct files before the question.

```sh
wcai reference add design docs/design.md
wcai reference list
wcai context preview --ref design --attach notes.txt "authentication"
wcai context explain --ref design "authentication"
wcai ask --ref design --attach notes.txt "Review authentication"
wcai chat --provider claude --ref design --topic "authentication"
wcai reference remove design
```

The question ranks passages for ask. The optional chat topic ranks
passages without sending a separate question. A missing topic or zero
matches selects the first passage and the review labels that fallback.
Use `context preview` with the same terms to inspect locally without
starting a provider. The invocation itself always builds a fresh snapshot.

Review the printed destination, filenames, line ranges, limits and complete
background. **R 2** removes the second selection from this call, renumbers
the remaining items and displays a fresh preview. Repeat as needed.
**Y** approves the last preview once. **W** launches without any WCAI
background. **N** or Enter cancels. Removal cannot revoke data already sent
or prevent a native agent reading files through its own workspace access.
File paths appear in the local review. Document records sent to the
provider contain a number, line range and passage. The passage itself
can include paths or other private information.

Document requests reject CI, redirected streams, `--share-context` and
`--no-context`. Ordinary requests retain the behavior below. Read the
transport table before selecting sensitive material for interactive chat.

## Approval and I/O

- Interactive calls summarize the provider, project, included sources, UTF-8
  size, budget and privacy risks on stderr. **V** shows the complete background
  and returns to the choices. **Y** shares that same snapshot once. **W**
  starts the provider without it. **N**, Enter, invalid input and EOF cancel.
  With CI set or any stream redirected, WCAI omits background by default.
- `--share-context` authorizes the context built at launch for one call.
  Files can change between a separate preview command and launch. Prefer
  interactive confirmation to approve the exact in-memory selection.
  `--no-context` skips retrieval and the approval prompt. Both forms still
  launch the provider in the current directory with its usual access.
- Chat needs terminal input and output. Shared background may start a
  billable turn. The native CLI controls the terminal and Ctrl+C. Ask sends
  the question and any approved background through the child stdin pipe.
  It never forwards unrelated piped input.
- Standard output and error are inherited separately. WCAI diagnostics use
  stderr. Provider exit codes propagate. A SIGINT termination maps to 130.
  Input and startup errors return 1. `--no-color` sets NO_COLOR for children.
  Native applications decide whether to honor it.

### Cancelling a request

Ask has no default deadline. Set `WCAI_ASK_TIMEOUT_MS` to an integer from
1 to 2147483647 for an optional deadline measured from process launch.
Zero disables it. It never limits chat, installation or the consent prompt.
For ask, WCAI returns 124 on timeout, 130 on interruption and 143 on
termination. After cancellation the direct child has up to two seconds
to exit before forced termination. A second interrupt forces termination
immediately. Windows can stop the child immediately on the first signal.
This does not guarantee that descendants or remote work have stopped.

### Interactive prompt privacy

| Provider and platform | Approved chat background | Limitation |
| --- | --- | --- |
| Codex on Windows, Linux and WSL2 | Initial prompt argument | The [interactive terminal](https://github.com/openai/codex/blob/main/codex-rs/tui/src/tui.rs) requires terminal stdin. The documented `exec -` pipe is for one-shot requests. |
| Claude Code on Windows | Initial prompt argument | [Claude Code cannot read the Windows keyboard with piped stdin](https://code.claude.com/docs/en/errors#claude-code-cant-read-the-keyboard-here). |
| Claude Code on Linux and WSL2 | Stdin pipe | Claude reads the keyboard from `/dev/tty`. A compatible CLI and a controlling terminal are required. WCAI never retries with a visible argument. |

Process inspection can expose prompt arguments. Choose **W** or
`chat --no-context` to avoid them. Chat without shared background always
inherits the terminal. The pipe keeps the initial prompt out of the
child's argument list. Provider history, logging and retention still apply.
WCAI does not write prompt files, inject keystrokes or place untrusted
records in a provider system prompt.

## Discovery and extensions

PATH must contain trusted absolute directories. WCAI skips the working
directory, including paths resolving to it. Windows also skips UNC and
drive-relative entries. PATHEXT controls filename discovery. An unsupported
script can be detected while a later native launcher remains available.
Windows execution accepts .exe and .com files and known adjacent npm entry
points for Codex, Claude, Gemini CLI and npm. It never evaluates shim scripts.
On WSL use Linux-native tools inside the distribution. GUI-only installs
may be missed. Empty WindowsApps Python aliases are ignored.

The packaged `launchers.json` declares names, tools, adapter IDs and
relative npm entry points. Validation restricts these to supported tools
and package layouts. Native arguments stay in the built-in adapters.

### Provider inspection schema v1

Append `--json` to `wcai provider list`, `detect` or `status`.
List skips filesystem checks. Detect inspects all entries. Status inspects
only the preferred provider and returns an empty list if no entry matches.
Each command writes one JSON object. No paths or credentials are included.

| Field | Type and allowed values |
| --- | --- |
| schemaVersion | Integer 1 |
| preferred | Provider ID string or null |
| authentication | String `unchecked` |
| providers | Array of objects with the five fields below |
| providers[].id | Provider ID string |
| providers[].name | Display name string |
| providers[].discovery | `unchecked`, `unsupported`, `missing`, `unsupported-launcher` or `available` |
| providers[].ask | `stdin`, `http`, `loopback` or null for unsupported requests |
| providers[].chat | Shared background transport `argument`, `stdin`, `http`, `loopback` or null for unsupported chat |

### Internal request contract

`request(mode, args, profile, context, options)` returns a promise. It
resolves with provider, mode, status, exitCode, transport, inputBytes and
contextBytes. Status is completed, failed, cancelled, denied or timeout.
Transport is terminal, argument, stdin, http, loopback or none. Counts measure UTF-8 bytes
of the initial payload and the included context. They exclude later terminal
input, native output and service traffic. Invalid requests, unavailable
launchers and startup errors throw. The CLI passes native output through.

An optional synchronous `authorize` callback must return true for each
requested action. It receives a frozen provider, mode, action and resource
record. Launch uses the resolved entry point and sharing uses `global`
or `project:<id>`. The preference command uses `set-preference` on
`profile.provider`. A callback can veto an action. Sharing still requires
the original per-call opt-in. The callback never receives the payload.

An optional AbortSignal cancels a pending confirmation or stops the
direct child and returns 130. The interactive CLI leaves keyboard Ctrl+C
to foreground chat. Programmatic cancellation sends SIGTERM to chat and
SIGINT to ask, with a two-second grace period. A native exit of 124 is
reported as failure unless WCAI actually triggered the deadline. After
launch, cancellation cannot recall transferred data.
