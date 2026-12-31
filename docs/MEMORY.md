# Memory and knowledge

| Location under the OS home | Purpose |
| --- | --- |
| .whitecastle-ai/profile.json | Name, language and optional profile, integrations and provider |
| .whitecastle-ai/projects.json | Array of project IDs and canonical source roots |
| .whitecastle-ai/Knowledge | Global notes |
| .whitecastle-ai/stack.json | Optional local overrides for stack.json |
| WhitecastleWorkspaces/ID | Obsidian-compatible project vault and assistant templates |
| WhitecastleWorkspaces/ID/Notes | Project notes and reviewed decisions |
| WhitecastleWorkspaces/ID/Sessions | Timestamped handoffs and development history |
| WhitecastleWorkspaces/ID/Imports/PLAN | Manifest, review checklist and untrusted snapshots |

Existing Notas and Sessoes folders take precedence. New notes are UTF-8
Markdown with timestamp and random suffix. Session and memory commands accept
a single line up to 8,000 characters. For a useful handoff record decisions,
evidence, uncertainty and next action. Longer decisions can be edited in the
vault. Shared architecture belongs in reviewed repository documentation.

Resume selects the latest session by filename. Search scans global notes and
the current project's root Markdown, notes, sessions and imported snapshots.
Use --all to explicitly include other projects. Search stops after 25 matching
lines and reads files up to 1 MiB. Imports deduplicate identical content
within one batch. Different plans remain independent.

Back up both private roots together. Registry paths are machine-specific.
No background synchronization or indexing runs. See the roadmap for proposed
retrieval and synchronization work.
