# Constitution

The non-negotiable principles for every repository created from this template.
It applies to humans and AI agents alike.

**MUST** = required. **SHOULD** = expected unless there is a documented reason not to.

## Precedence

1. This constitution.
2. Repository-specific rules (`AGENTS.md`, `.github/copilot-instructions.md`).
3. Task-specific instructions.

If a lower-level rule conflicts with this document, the constitution wins.
Raise the conflict instead of silently choosing one side.

---

## 1. Quality and security come first

- Changes MUST NOT trade security or correctness for speed.
- CI MUST run on every pull request. At minimum, it runs build, lint, tests, secret scanning, and a dependency audit.
- Errors MUST surface clearly. Do not swallow exceptions or hide failures.
- Code SHOULD be readable by a beginner. Prefer clear code to clever code.

_Why: these are learning repos. Bad habits learned early are expensive to unlearn._

## 2. Secrets and identity

- Secrets MUST NOT be committed. Commit a `.env.example` with placeholder values instead.
- Runtime secrets MUST live in the cloud provider's secret manager (AWS Secrets Manager, Azure Key Vault, or Google Secret Manager) or in CI secrets.
- CI SHOULD authenticate to clouds with OIDC (workload identity federation), not long-lived access keys.
- Every identity (user, service, or CI) MUST have least-privilege permissions.
- Root and admin cloud accounts MUST use MFA and MUST NOT be used for day-to-day work.
- Logs MUST NOT contain secrets, tokens, or personal data.

_Why: leaked cloud keys are the most common and costly beginner mistake._

## 3. Cloud cost guardrails

- Every cloud account MUST have a budget alert before any deployment.
- Prefer free-tier and scale-to-zero services (for example Lambda, Azure Functions, or Cloud Run).
- Every cloud resource MUST be tagged or labeled with at least `project` and `owner`.
- Every repository that deploys resources MUST document how to tear everything down.
- Agents MUST ask before creating any resource that could incur cost.

_Why: learning should not produce surprise bills._

## 4. Infrastructure as Code

- Cloud resources MUST be defined in code (for example Terraform, Bicep, AWS CDK, or Pulumi), not created by hand in a console.
- Every environment MUST be reproducible from the repository and destroyable with one documented command.

_Why: if it is not in code, it cannot be reviewed, repeated, or cleaned up._

## 5. Simplicity first

- Build the smallest thing that works. Do not add abstractions, layers, or features "for later."
- Each new dependency MUST have a clear reason. Prefer the standard library or the platform when reasonable.

_Why: less code means fewer bugs, a smaller attack surface, and easier learning._

## 6. Dependency hygiene

- Dependency versions MUST be pinned through a lockfile.
- Automated update tooling (Dependabot or Renovate) SHOULD be enabled.
- Agents MUST verify that a package actually exists and is maintained before adding it. Never invent package names or APIs.

## 7. Testing: just enough, and real

- Tests MUST cover real behavior: the things a user or caller depends on.
- Write one focused test per behavior. Every bug fix MUST include a regression test.
- Tests MUST NOT:
  - restate the implementation
  - check constants, defaults, or framework behavior
  - capture every scenario discussed during design
- Tests MUST use fake data only, never real personal data.

_Why: tests are code that must be maintained. Tests that guard nothing are a cost without a benefit._

## 8. Documentation: separated, minimal, current

- Human documentation and agent documentation MUST be kept separate:

  | Audience | Location |
  |---|---|
  | Humans | `README.md`, `CONTRIBUTING.md`, `docs/` |
  | Agents | `AGENTS.md`, `.github/copilot-instructions.md` |

- A document MUST be kept only if it is needed to maintain or understand the project.
- Each fact MUST live in exactly one place. Link to it; do not copy it.
- Stale documentation MUST be updated or deleted in the same change that made it stale.
- Significant decisions SHOULD be recorded as short Architecture Decision Records (ADRs) in `docs/decisions/`.

_Why: duplicated or stale docs mislead both people and agents._

## 9. Change workflow

- All changes go through a branch and a pull request. Nobody pushes directly to `main`.
- Changes SHOULD be small and focused on one concern.
- Commit messages SHOULD follow [Conventional Commits](https://www.conventionalcommits.org/) (for example `feat:`, `fix:`, or `docs:`).

### Definition of done

A change is done when:

- it builds
- lint and tests pass in CI
- no secrets, debug code, or unexplained TODOs remain
- the documentation that needs updating is updated
- cloud resources it created are tagged and have teardown steps

## 10. Privacy and mobile apps

- Apps MUST request only the permissions they actually use, and explain why to the user.
- Personal data MUST be minimized, encrypted in transit, and never stored without need.
- User interfaces SHOULD meet basic accessibility standards (labels, contrast, scalable text).

## 11. Observability

- Services SHOULD use structured logs and expose a basic health check.
- Logs follow the secrets and privacy rules above.

## 12. AI agent conduct

- Agents MUST ask before destructive or irreversible actions. Examples:
  - deleting resources or data
  - force-pushing or rewriting history
  - running migrations
  - changing IAM permissions or billing settings
- Agents MUST ask when requirements are ambiguous instead of guessing.
- Agents MUST explain why they chose an approach, not just what they changed. These repos exist for learning.
- Agents MUST NOT weaken security controls, tests, or CI checks to make a change pass.

## 13. Stack neutrality

- This constitution stays independent of any language, framework, or cloud.
- Rules for a specific stack belong in each repository's `AGENTS.md` and `docs/`, never here.

---

## Amending this constitution

- Amendments go through a pull request that explains the reason.
- Significant changes SHOULD be recorded as an ADR in `docs/decisions/`.
- Keep this document short. If a rule is not worth enforcing, remove it.
