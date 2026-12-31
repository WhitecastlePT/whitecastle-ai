# Providers

Use `wcai providers` or `wcai provider list` for the catalog. Run
`wcai provider detect` to inspect command availability. The registry maps
each ID to a label and optional tool ID in diagnostics.js.

| ID | Evidence |
| --- | --- |
| claude | Claude Code command claude |
| codex | OpenAI Codex CLI command codex |
| gemini | Gemini CLI command gemini |
| ollama | Ollama command ollama |
| openai-compatible | Manual preference, no endpoint probe |
| local | Manual preference, no model scan |

`wcai provider use codex` persists the ID under provider in the local profile,
even if the executable is absent. `wcai provider status` checks the selected
entry again. Integration selections are independent. There is no model
execution, credential lookup, automatic fallback or installation.

Detection searches absolute PATH entries for executables and Windows command
shims. Windows UNC and drive-relative entries are skipped. doctor also checks a common Windows Obsidian location and the Windows
WSL launcher. GUI-only installs can be missed. WSL launcher presence leaves
distribution availability unknown. Empty WindowsApps Python aliases are ignored,
which can miss Store installations. Other CLI shims may be inactive.

To extend discovery, add a tool mapping, registry entry and synthetic positive
and negative tests. Future execution adapters should declare capabilities,
accept a scoped request and cancellation signal, require approval for data
transfer, reuse each CLI's own login and leave secrets with their owner.
Never parse third-party authentication files. Treat endpoint configuration
as private and require an explicit choice before sending local context.
