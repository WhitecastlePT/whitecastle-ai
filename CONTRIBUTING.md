# Contributing

Start with [AGENTS.md](AGENTS.md). Use a small branch and a reproducible case.
Review existing edits with `git status --short` and `git diff`.
Run `npm test` before and after the change. See [development](docs/DEVELOPMENT.md)
for isolated testing. No package installation is required.

Include a regression test for behavior changes. Cover error handling, privacy
boundaries and legacy usage. Use synthetic fixtures. For CLI changes check both
redirected output and terminal output. Avoid platform-specific shell syntax.

Update README.md, CHEATSHEET.md, ROADMAP.md, CHANGELOG.md and affected design
documents. Review staged and unstaged diffs, new files, the npm file allowlist
and `git diff --check`. Remove private paths and secrets from examples and logs.
Describe impact, compatibility, tests and remaining gaps in the pull request.
Obtain explicit approval before pushing.
