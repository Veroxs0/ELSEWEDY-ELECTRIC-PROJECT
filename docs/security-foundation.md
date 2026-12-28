# VoltSpec — Security Foundation (review candidate)

This change is a first defensive hardening milestone, not a multi-tenant or
production-readiness certification. It changes backend access policy without a
database migration or a frontend redesign.

## Effective policy

- Platform administration is permitted only for authenticated, active platform
  administrators. Organization-wide administration is restricted until scoped
  organization memberships can be implemented.
- Ordinary self-registration creates only standard accounts. Self-service company
  registration is intentionally paused until verified, tenant-scoped onboarding
  is available. Existing administrators must be reviewed before a production
  deployment. For a new developer database only, a trusted host operator can
  provision the first platform administrator interactively:
  `python -m src.admin_bootstrap --email admin@example.test --name "Local Admin"`.
  No password is accepted via command-line arguments or returned by the command.
- Engineering-only workflow actions require a trusted engineering-capable
  account; the existing project-level access checks also remain in place.
- AI conversations use principal, role, workflow and resource namespaces. This
  intentionally starts new conversations rather than attaching existing
  unscoped memory to a potentially unrelated user. Historical memory has not
  been migrated or deleted.
- Administrative credential/status and role changes revoke prior sessions.
- File handling enforces authenticated access, a 10 MiB application read cap,
  and normalized document names. Configure a separate request-body cap at
  ingress; MIME validation, real parsing, malware scanning and safe storage
  are a later milestone.

## Validation

From the repository root, with FastAPI and httpx installed:

```sh
python -m unittest discover -s tests -p 'test_security_foundation.py' -v
python -m unittest discover -s tests -p 'test_contact.py' -v
python -m compileall -q src
```

The focused suite uses a disposable database. No production data or AI
provider credentials are required. It exercises authorization, registration,
session revocation, safe first-admin provisioning, namespace isolation and
bounded file reads. Full AI/CAD/RAG integration requires the project's
dependencies, isolated non-production provider credentials and a team review.

## Next milestone — do not deploy before these gates

- Design explicit organization membership, assignment and tenant-scoped
  permissions for projects, admin actions, data and every AI/MCP operation.
  The current global elevated-role model has not been converted.
- Decide the verified company and employee onboarding workflow and update the
  frontend accordingly; avoid provisioning global privileges from a public form.
- Confirm engineering role semantics with the engineering team and ensure
  approvals and technical artifacts are independently validated.
- Add rate limits, safe error/log handling, stronger password storage, secure
  session transport and recovery, and dependency/secret scanning in CI.
- Complete end-to-end regression using the pinned application dependencies.

Do not merge until the team approves these policy changes and integration tests
are completed on the review branch.
