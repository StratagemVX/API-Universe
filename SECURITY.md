# Security Policy & Sandbox Boundaries

1. **SSRF Prevention (`/api/v1/playground/execute`)**: Outbound proxy destinations are strictly allowlisted to the local educational backend (`localhost:4000` / `127.0.0.1:4000`). Cloud metadata endpoints (`169.254.169.254`), private networks, and arbitrary external hosts are rejected with `403 Forbidden`.
2. **Isolated Code Execution (`/api/v1/lab/execute`)**: Learner JavaScript/TypeScript runs inside `node:vm` with a strict 500ms timeout and zero access to `process`, `require`, `fs`, `child_process`, or `net`.
3. **Command Laboratory (`/command-lab`)**: No host shell is exposed; only approved educational `curl` HTTP requests against the sandbox are executed.
4. **Authentication & RBAC**: Passwords are salted & hashed via `scryptSync`. JWTs use HMAC-SHA256 with `timingSafeEqual` verification. Refresh tokens are SHA-256 hashed in SQLite with rotation and reuse-detection family revocation.
5. **Synthetic Data**: All student, order, payment, healthcare FHIR, and banking examples use synthetic data only.
