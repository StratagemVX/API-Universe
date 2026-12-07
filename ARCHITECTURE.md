# System Architecture

API Universe separates concerns cleanly across four workspace packages:

1. **Design Foundations (`@api-universe/design-tokens`)**: Warm paper editorial palette (`#F7EFE4` canvas, `#1D1B18` ink), `Times New Roman` headings, `JetBrains Mono` technical typography, 4px spacing grid, paper-like offset shadows, and `prefers-reduced-motion` support.
2. **Curriculum Engine (`@api-universe/curriculum`)**: Strongly-typed 12-level, 120-module syllabus with 24-step educational progression, Beginner/Developer/Architect depth modes, 240+ validated exercises, 12 capstone specifications, and searchable encyclopedia/glossary.
3. **Educational Backend (`@api-universe/api`)**:
   - **Persistence**: `node:sqlite` (`DatabaseSync`) with normalized relational tables, foreign keys, ACID transactions, and `/api/v1/sandbox/reset`.
   - **Multi-Protocol Surface**: REST v1, GraphQL (`/graphql`), gRPC/Connect (`/api/grpc/*`), SOAP (`/api/v1/soap`), JSON-RPC/MCP (`/api/v1/rpc`), WebSockets (`/ws`), SSE (`/api/v1/sse/stream`), and HMAC-SHA256 Webhooks.
   - **Security Boundaries**: Constant-time JWT/HMAC verification, scrypt password hashing, token-bucket rate limiting, RFC 9457 Problem Details errors, SSRF-blocked playground proxy, and 500ms-timeout `node:vm` coding sandbox.
4. **Interactive Frontend (`@api-universe/web`)**: Next.js 15 App Router with lazy-loaded Three.js 3D API World (automatic 2D fallback), reusable 17-type Visualization Engine, API Playground, Database Explorer, Architecture Simulator, and Offline Curriculum Tutor.
