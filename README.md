# API Universe — Zero-to-Mastery Interactive API Engineering Laboratory

**Author:** `@the.suryaputraa` · **Repository:** https://github.com/StratagemVX/API-Universe.git · **Live Production Deployment:** https://api-universe-eight.vercel.app

API Universe is an interactive computer science textbook and live API engineering workbench covering **120 modules across 12 levels**, **240+ validated practical exercises**, **12 end-to-end capstone projects**, a **2.5D Isometric Visualization Engine**, a **7-layer Microscopic 2.5D Architecture Explorer**, and a **real educational backend** supporting REST, GraphQL, gRPC/Connect-JSON, SOAP, JSON-RPC, Server-Sent Events (SSE), WebSockets, signed HMAC Webhooks, and an isolated `node:vm` coding sandbox.

---

## Core Capabilities

### 1. Guided 2.5D Isometric Lesson Player (`/`)
- **Opens directly into the interactive lesson** (*How an API Request Travels* & *Latency & Throughput*) with zero marketing scroll blocking the workspace.
- **Pure-SVG 2.5D Vector Engine** ([`IsometricScene.tsx`](apps/web/src/components/isometric/IsometricScene.tsx), [`IsometricIcons.tsx`](apps/web/src/components/isometric/IsometricIcons.tsx), [`projection.ts`](apps/web/src/components/isometric/projection.ts)):
  - Vector laptop (plinth, keyboard deck, key rows, inset trackpad, browser screen, URL & `"you"` pills), amber DNS Resolver, blue Web/App Server with utilization bar, lilac cylinder Database, and `1,000 users` slab.
  - Port-to-port routing rendered beneath machine artwork around a rounded foreground elbow with direction-accurate arrowheads and `4.3`-radius animated dots (`Request`, `Response`, `Handshake`, `Slow/Error`).
- **Ten-State Timing Model & Scenario Toggles**:
  - `Hit Enter` (`—`) → `Find address` (`20 ms`) → `Connect` (`80 ms`) → `Request` (`120 ms`) → `Fetch data` (`135 ms`) → `Response` (`155 ms`, HTML 120 KB) → `More files` (`275 ms`, 40 multiplexed assets) → `Slow query` (`540 ms`, 400 ms unindexed scan) → `Far away` (`705 ms`, Sydney ↔ Virginia) → `Recap` (`155 ms` = `25 ms` work + `130 ms` network waiting).
  - Interactive toggles (`DNS Cached`, `Connection Reused`, `Cache HIT`) recompute HUD readouts, guide copy, and laptop badges from a single source of truth.
- **URL Step Restoration & Accessibility**:
  - Syncs `?lesson=...&step=...` with browser Back/Forward (`popstate`), scopes `ArrowLeft`/`ArrowRight`/`R`/`Space` shortcuts away from inputs and open popovers, and provides SVG `<title>`/`<desc>`, `aria-live="polite"`, and Reduced Motion mode.

### 2. Visual Laboratory & 7-Layer Microscopic 2.5D World
- **Diagram lessons (`/visual-lab`)**: Single active player with a searchable, grouped selector across **17 distinct diagram families** (`network-topology`, `client-server`, `http-lifecycle`, `sequence-diagram`, `distributed-tracing`, `auth-flow`, `api-gateway`, `database-transaction`, `cache-behavior`, `load-balancing`, `microservices`, `message-queue`, `websocket-connection`, `graphql-resolver`, `grpc-streaming`, `retry-timeout`, `deployment-pipeline`).
- **Architecture layers (`/2.5d-world`)**: Pure-SVG 7-layer semantic architectural explorer (`L1` Internet & DNS through `L7` Internal Server/DB) with `Guided Mode`, `Explore Mode (Semantic Zoom)`, and drill-down breadcrumbs (`/3d-world` redirects cleanly to `/2.5d-world`).

### 3. 12-Level Curriculum & 29 Platform Destinations
| Group | Routes |
| --- | --- |
| **Curriculum** | `/` (Home Guided Lesson), `/roadmap` (12-Level Roadmap), `/modules` (All 120 Modules + `/modules/[slug]`), `/rest-mastery` (RFC 9110 / RFC 5789 Matrix), `/projects` (12 Capstones linked to module slugs) |
| **Interactive Labs** | `/playground` (API Playground), `/visual-lab` (Diagram lessons), `/2.5d-world` (Architecture layers), `/database-explorer` (Live Sandbox Store), `/coding-lab` (Isolated JS/TS/HTTP Runner), `/command-lab` (HTTP CLI + Standard cURL Export), `/architecture-builder` (Build a topology Simulator), `/debugging` (6 Incident Scenarios) |
| **Specialized Labs** | `/architecture-explorer` (Compare API styles), `/labs/graphql` (Field Selection, Aliases & Variables), `/labs/grpc` (Connect-JSON & Proto3), `/labs/websocket` (RFC 6455 Close Codes), `/labs/webhooks` (HMAC-SHA256 Dispatch), `/labs/auth` (JWT + Refresh Rotation + RBAC), `/labs/security` (SSRF / Rate Limit / Validation), `/labs/monitoring` (Live Telemetry SLIs) |
| **Reference & Learner** | `/encyclopedia` (RFC-grounded Reference), `/glossary`, `/interview-prep` (120 Questions with 40→120 pagination), `/progress`, `/bookmarks`, `/notes`, `/docs` (Live OpenAPI 3.1.0), `/settings` |

---

## Repository Structure

```text
.
├── apps/
│   ├── api/                 # Express + node:sqlite + ws standalone educational backend (port 4000)
│   └── web/                 # Next.js 15 App Router frontend + same-origin /api & /graphql routes (port 3000)
├── packages/
│   ├── curriculum/          # 12 levels, 120 modules, 240+ exercises, 12 capstones, encyclopedia & glossary
│   └── design-tokens/       # Warm-paper semantic color, JetBrains Mono / Times typography, spacing & shadow tokens
├── tests/
│   └── e2e.spec.mjs         # Playwright end-to-end, visual layout, GraphQL, WebSocket, capstone & responsive suite
├── docs/                    # Audits, screenshots, videos, and design-system documentation
├── LICENSE                  # MIT License
└── package.json             # npm workspaces root
```

---

## Quick Start & Commands

### Prerequisites
- **Node.js** `>= 22.0.0` (verified with `node:sqlite` support)
- **npm** `>= 10`

### Installation, Build & Local Run
```bash
npm install
npm run typecheck
npm run build
npm test
npm run dev
```
- **Frontend (`apps/web`)**: `http://localhost:3000`
- **Standalone Backend (`apps/api`)**: `http://localhost:4000` (`ws://localhost:4000/ws`)

### Verification Suites
```bash
# 1. Workspace TypeScript check across all 4 packages
npm run typecheck

# 2. Curriculum completeness (3/3) + Backend API integration (5/5)
npm test

# 3. Isometric geometry & collision-free layout validation (2/2)
node --test apps/web/src/components/isometric/layoutValidator.test.mjs

# 4. Playwright E2E, visual regression, responsive & protocol suite (7/7)
npm run build
npm --workspace=@api-universe/web run start
npx playwright test --reporter=list
```

> **Note on Serverless vs. Persistent Hosting:** On Vercel serverless deployments, REST, GraphQL, Connect-JSON, SSE (`/api/v1/sse/stream`), and OpenAPI endpoints run via same-origin Next.js route handlers. Full persistent RFC 6455 `/ws` WebSocket upgrades and `node:sqlite` file persistence run on the standalone `apps/api` server (`port 4000`).

---

## Credits, References & Standards Acknowledgements

### Visual & Educational Pedagogy References
- **Designed to Scale** (`https://designed-to-scale.vercel.app/`, by **`@DilumaSanjaya`**): Primary pedagogical and visual design inspiration for step-driven isometric architectural storytelling, warm paper editorial aesthetic, progressive topology expansion, foreground elbow routing, and the 10-step *How a Request Travels* / *Latency & Throughput* teaching sequences. All SVG artwork, isometric projection math, step definitions, and application source code in API Universe were authored independently without copying proprietary source code or assets.
- **GitHub Universe** (`https://github-universe-omega.vercel.app/`): Reference inspiration for structured multi-module technical curriculum organization and interactive engineering lab workflows.

### Protocol & Engineering Standards Referenced
- **IETF RFC 9110** — *HTTP Semantics* (§9.2.1 Safe Methods, §9.3.1 GET request content semantics, §13 Conditional Requests / ETags)
- **IETF RFC 5789** — *PATCH Method for HTTP* (§2 Idempotency & conditional `If-Match` / `Content-Location` caching)
- **IETF RFC 6455** — *The WebSocket Protocol* (§7.4.1 Status Codes `1000` Normal Closure vs. `1006` Abnormal Closure)
- **IETF RFC 9457** — *Problem Details for HTTP APIs*
- **OpenAPI Specification 3.1.0** — Live machine-readable API contract served at `/api/openapi.json`
- **GraphQL Specification (October 2021)** — Object field selection, root/field aliases, and variables
- **Protocol Buffers / Connect-JSON** & **OAuth 2.0 / PKCE / JWT (RFC 7519)** & **OWASP API Security Top 10**

---

## License & Third-Party Verification

### Project License
API Universe is licensed under the **MIT License** — see [`LICENSE`](LICENSE).  
Cross-verified consistent `"license": "MIT"` across the root [`package.json`](package.json) and all four workspace manifests:
- `apps/api/package.json` (`MIT`)
- `apps/web/package.json` (`MIT`)
- `packages/curriculum/package.json` (`MIT`)
- `packages/design-tokens/package.json` (`MIT`)

### Verified Direct Third-Party Dependency Licenses
Checked directly against installed `node_modules/*/package.json` manifests:

| Package | Version | License (SPDX) | Role |
| --- | --- | --- | --- |
| `next` | `15.5.29` | `MIT` | App Router framework & serverless API routes |
| `react` / `react-dom` | `19.3.1` | `MIT` | UI rendering |
| `lucide-react` | `0.468.0` | `ISC` | UI icons |
| `express` | `4.22.3` | `MIT` | Standalone educational API server |
| `cors` | `2.8.6` | `MIT` | CORS middleware |
| `ws` | `8.23.1` | `MIT` | Standalone RFC 6455 WebSocket server |
| `zod` | `3.25.76` | `MIT` | Request/response schema validation |
| `typescript` | `5.9.3` | `Apache-2.0` | Type checking & compilation |
| `esbuild` | `0.28.2` | `MIT` | Test bundling for geometry validator |
| `@playwright/test` | `1.65.2` | `Apache-2.0` | End-to-end & visual regression testing |

All direct dependencies use permissive open-source licenses (`MIT`, `ISC`, `Apache-2.0`) compatible with the project's `MIT` license.
