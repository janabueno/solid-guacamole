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

<!-- Fill in when this template is used for a real project. Delete sections that don't apply. -->

- **Stack:** _TBD_ (for example React Native, Node.js, Python)
- **Cloud:** _TBD_ (AWS, Azure, or Google Cloud)
- **Build:** `_TBD_`
- **Test:** `_TBD_`
- **Lint:** `_TBD_`
- **Deploy / teardown:** `_TBD_`
