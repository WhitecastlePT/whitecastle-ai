# Security and privacy

WCAI assumes a trusted local OS account and package. Private files are plaintext.
Keep the home directory, state and vaults outside repositories and unapproved
sync services. Restrict access with OS permissions. POSIX modes on new private
files and directories do not configure Windows ACLs. Avoid secrets in command
arguments, notes, shell history, screenshots and diagnostic output.

Project registration resolves real paths. Reject volume roots, home and its
ancestors, known system trees, overlaps with state and vaults, and ancestors
or descendants of the running package. The package root itself is allowed
for source development outside node_modules. This is a path guard, not a
sandbox. Custom mount points, hard links and concurrent file replacement
require a trusted filesystem. A profile edited by another user is unsafe.

Diagnostics inspect filenames and file accessibility. They do not execute
candidate tools, inspect credentials, start services or install packages.
A matching file can be a shim or an unrelated executable.

Profile writes use a short-lived profile.lock directory in private state.
If a process stops unexpectedly, verify no writer is running and back up the
profile before moving a stale lock aside. Repair malformed JSON locally.
Configuration errors omit JSON fragments to avoid echoing private data.

## Migration trust boundary

Discovery lists local path evidence. Limit scope with --root. Preview reads
eligible text and may reveal filenames. Filters exclude known sensitive names,
caches, changelogs, dependencies, temporary files and generated trees.
Content screening at preview is heuristic. Review originals locally before
applying. A plan ID detects changes and does not authenticate a source.

Apply recomputes the plan, stages content and renames a complete batch.
On repeat, a missing review file or mismatched manifest or snapshot is a
conflict. Review.md may contain user edits and its contents are not compared.
Instructions remain untrusted even after import. Never execute embedded
commands or follow links automatically. Review third-party Markdown renderers
and plugins before opening external content. Search snippets can contain
hostile text. Never transmit them without approval.

If a batch contains sensitive data, stop sharing the vault, identify the batch
using its manifest and isolate it outside the vault with the owner's approval.
Check sync copies and rotate exposed credentials through their owning service.
Report issues privately to maintainers using synthetic reproductions.
