# Agent instructions

Read [`CONSTITUTION.md`](CONSTITUTION.md) first. It overrides everything in this file.

This file is for AI agents. Human-facing docs live in `README.md`, `CONTRIBUTING.md` and `docs/`.
Do not duplicate content between the two audiences. Link to it instead.

## Working rules

- Keep changes small and focused. Explain the reasoning behind non-obvious choices.
- Ask before you:
  - do anything destructive or irreversible
  - do anything that costs money
  - change security settings (IAM, secrets, CI checks)
- Never commit secrets. Use `.env.example` for configuration shape.
- Verify that a package exists and is maintained before adding it.
- Tests: cover real behavior only, plus a regression test for each bug fix.
- Docs: update or delete docs that your change makes stale. Do not create notes, plans, or summaries in the repository unless asked.

## Repository specifics

- **Stack:** Plain HTML, CSS, and JavaScript in [`src/`](src/). Node.js and npm are used only for development tooling.
- **Build, lint, and test:** Use the `build`, `lint`, and `test` npm scripts defined in [`package.json`](package.json). Follow the [local setup in the README](README.md#running-the-tests) and place browser tests in [`tests/`](tests/).
- **Deploy / teardown:** See [Publishing in the README](README.md#publishing). Link each new game from [`src/index.html`](src/index.html).
