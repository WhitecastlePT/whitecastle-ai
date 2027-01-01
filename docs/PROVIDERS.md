# Provider execution

Run `wcai providers` for the registry, `wcai provider detect` for file
presence and `wcai provider status` for the saved preference. Neither
detection nor switching authenticates or starts a provider. Sign in
through the provider's own CLI before using WCAI.

| ID | Interactive chat | Single request |
| --- | --- | --- |
| codex | codex with optional initial prompt | codex exec - |
| claude | claude with optional initial prompt | claude --print |
| gemini, ollama | CLI discovery only | Planned |
| openai-compatible, local | Preference only | Planned |

For 0.5.0, local help was verified on Windows 11 on 2027-01-01 with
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
points for Codex, Claude and npm. It never evaluates shim scripts.
On WSL use Linux-native tools inside the distribution. GUI-only installs
may be missed. Empty WindowsApps Python aliases are ignored.

A registry entry exposes a name, optional tool ID and optional
`prepare(mode)`. Preparation checks availability without sending data and
returns a launcher accepting `{question, background}` after consent. A
launcher returns a numeric exit status. Add synthetic success, cancellation,
failure and isolation tests for each adapter. Never parse credentials or
silently change endpoints. Capabilities, structured results and a shared
cancellation interface are [planned for 0.6.0](../ROADMAP.md).
