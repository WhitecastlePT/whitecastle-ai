# Development

Use Node.js 22+ with npm. Run `node cli.js --help` or `npm test` from the
checkout. Both npm binaries point to cli.js. Update package.json's files list
when adding runtime modules. Version output reads the package metadata.

Tests use node:test, spawn Node directly and override HOME and USERPROFILE for
child processes. Use fs.mkdtempSync under os.tmpdir and clean up only your own
fixture. Never point a fixture at an existing profile. Use path.join, argument
arrays and UTF-8. Exercise spaces, accents, junctions and reserved device names.

| Suite | Coverage |
| --- | --- |
| cli.test.js | Existing commands, scoping, language and nested projects |
| vault.test.js | Creation, legacy entry point, links and preservation |
| migrate.test.js | Preview, changed plans, deduplication and private paths |
| onboarding.test.js | Self-registration, setup, providers, color and exclusions |

GitHub Actions runs npm test and a package dry run on Windows and Ubuntu with
Node 22, 24 and 26. Check `npm pack --dry-run --ignore-scripts` against the
allowlist. Keep pseudoterminal recordings in a disposable directory.
A Linux runner does not exercise WSL mount semantics. For manual verification
use a disposable OS account or isolated shell with both home variables set to
an empty temporary directory. In a real terminal with CI unset, run the CLI
without arguments, choose a profile, then repeat to confirm status. Interrupt
configure before the last answer and verify the profile stays unchanged.
On WSL2 repeat with a project on the Linux filesystem and on a mounted drive.
Check that a Windows system tree is refused. Keep private storage off shared drives.

To work on WCAI deliberately, run `node cli.js init whitecastle-ai` once at the
checkout root. Use status, session, memory and resume as for other projects.
Do not place a private home or vault in the checkout.
