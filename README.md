# my-agents-template

A template repository for learning projects (mobile apps and small cloud services on AWS, Azure and Google Cloud), with AI agent guidance built in.

## What's here

| File | Audience | Purpose |
|---|---|---|
| [`CONSTITUTION.md`](CONSTITUTION.md) | Everyone | Non-negotiable principles: quality, security, cost, testing, docs |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | Humans | How to make changes |
| [`docs/decisions/`](docs/decisions/) | Humans | Short records of significant decisions |
| [`AGENTS.md`](AGENTS.md) | AI agents | How agents work in this repo |
| [`.github/copilot-instructions.md`](.github/copilot-instructions.md) | GitHub Copilot | Points to `AGENTS.md` |
| [`.github/rulesets/protect-main.json`](.github/rulesets/protect-main.json) | Humans | Branch protection for `main` |
| [`scripts/apply-ruleset.ps1`](scripts/apply-ruleset.ps1) | Humans | Applies the ruleset to a repository |

## Using this template

1. Create a new repository from this template.
2. Fill in the **Repository specifics** section of `AGENTS.md`.
3. Replace this README with one that describes your project.
4. Before your first deployment, set a budget alert on your cloud account (see the constitution, section 3).
5. Protect `main`. Templates don't copy rulesets, so apply it to each new repository:

   ```powershell
   ./scripts/apply-ruleset.ps1 -Repo <owner>/<repo>
   ```

   The ruleset blocks deleting `main` and force-pushing to it, and requires a pull request with 0 approvals (you can't approve your own pull request).
   Rulesets only work on public repositories, or on private ones with GitHub Pro, Team or Enterprise.
   Once CI exists, add your CI job as a required status check in **Settings → Rules → Rulesets**.
6. Turn on secret scanning and Dependabot in the repository settings.
