# API Universe — Zero-to-Mastery Interactive API Engineering Laboratory

**Author:** `@the.suryaputraa` · **Repository:** https://github.com/StratagemVX/API-Universe.git · **Live Production Deployment:** https://api-universe-eight.vercel.app

API Universe is an interactive computer science textbook and live API engineering workbench built for learning how modern APIs, networks, and distributed systems actually work—from pressing Enter in a browser to DNS, TCP/TLS handshakes, HTTP/2 multiplexing, SQL execution, GraphQL field resolution, gRPC streaming, WebSockets, OAuth 2.0/PKCE, and production SRE telemetry.

---

## Visual Tour & Screenshots

### 1. Guided 2.5D Lesson Player (`/`) — *How an API Request Travels*
The homepage opens directly into the 3-column interactive 2.5D lesson workspace: a collapsible 12-level course tree on the left, the pure-SVG isometric stage + 10-stop timeline in the center, and the step-by-step guide, learning objectives (`0 of 5` → `5 of 5`), and live backend inspector on the right.

| Step 1 · Hit Enter (`—`) | Step 2 · Find Address (`20 ms`) |
| --- | --- |
| ![Step 1 Hit Enter](docs/screenshots/repair-step1-1363.png) | ![Step 2 Find Address](docs/screenshots/repair-step2-dns.png) |

| Step 5 · Fetch Data (`135 ms`) | Step 6 · Response (`155 ms`) |
| --- | --- |
| ![Step 5 Fetch Data](docs/screenshots/repair-step5-fetch.png) | ![Step 6 Response](docs/screenshots/repair-step6-response.png) |

| Step 7 · More Files (`275 ms`) | Step 8 · Slow Query (`540 ms`) |
| --- | --- |
| ![Step 7 More Files](docs/screenshots/repair-step7-more-files.png) | ![Step 8 Slow Query](docs/screenshots/iso-showcase-slow-query.png) |

| Step 9 · Far Away (`705 ms`) | Step 10 · Recap (`155 ms`) |
| --- | --- |
| ![Step 9 Far Away](docs/screenshots/repair-step9-far-away.png) | ![Step 10 Recap](docs/screenshots/repair-step10-recap.png) |

### 2. *Latency & Throughput* + *Microscopic 2.5D API World* + *Mobile (`390px`)*
| Lesson 2 · Latency & Throughput | Architecture Layers (`/2.5d-world`) | Mobile (`390px`) |
| --- | --- | --- |
| ![Latency & Throughput](docs/screenshots/iso-latency-throughput.png) | ![Microscopic 2.5D World](docs/screenshots/api-universe-25d-1440.png) | ![Mobile 390px](docs/screenshots/repair-phone-390.png) |

---

## Ten-State Timing Model & Scenario Arithmetic

All HUD readouts (`DNS Lookup`, `Connect`, `Req + Server`, `Download`, `Total`), guide text, and laptop status pills are computed from one unified scenario state:

| Step | Label | What Happens | DNS | Connect | Req + Server | Download | Total |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **1** | `Hit Enter` | Laptop centered with `https://shop.example` and `"you"` pill | `—` | `—` | `—` | `—` | `—` |
| **2** | `Find address` | Amber DNS Resolver returns `203.0.113.7` | `20 ms` | `—` | `—` | `—` | `20 ms` |
| **3** | `Connect` | Two 30 ms round trips for TCP + TLS 1.3; DNS dims to cached | `20 ms` | `60 ms` | `—` | `—` | `80 ms` |
| **4** | `Request` | `GET /products` travels around foreground elbow (`30 ms + 10 ms`) | `20 ms` | `60 ms` | `40 ms` | `—` | `120 ms` |
| **5** | `Fetch data` | Lilac Database added up-right; 15 ms indexed SQL query | `20 ms` | `60 ms` | `55 ms` | `—` | `135 ms` |
| **6** | `Response` | `HTML, 120 KB` returns in reverse around elbow to laptop | `20 ms` | `60 ms` | `55 ms` | `20 ms` | `155 ms` |
| **7** | `More files` | HTTP/2 multiplexes 40 assets on 1 connection (`+120 ms`) | `20 ms` | `60 ms` | `55 ms` | `140 ms` | `275 ms` |
| **8** | `Slow query` | Unindexed SQL scan jumps from 15 ms to 400 ms (`+385 ms`) | `20 ms` | `60 ms` | `440 ms` | `20 ms` | `540 ms` |
| **9** | `Far away` | Sydney ↔ Virginia widens gap (`~200 ms` per round trip) | `20 ms` | `400 ms` | `225 ms` | `60 ms` | `705 ms` |
| **10** | `Recap` | `25 ms` work + `130 ms` network waiting; hands off to Lesson 2 | `20 ms` | `60 ms` | `55 ms` | `20 ms` | `155 ms` |

- **Scenario Toggles:** Toggling `DNS Cached` drops DNS to `0 ms` (`135 ms` total on Step 6); `Conn Reused` drops Connect to `0 ms` (`95 ms`); `Cache HIT` skips the Database (`140 ms`).
- **Lesson 2 (*Latency & Throughput*):** Opens with `1,000 users` facing a blue `App Server` (`p50: 120 ms`, `p99: 180 ms`, `Throughput: 50 req/s`, `Utilization: 10%`), progressing through 10 beats (`Baseline`, `Lat vs Tput`, `More traffic`, `Queue curve`, `Tail p99`, `Add capacity`, `Distance`, `In flight`, `Fan-out`, `Recap`) with interactive capacity sliders.

---

## Complete 12-Level Curriculum (120 Modules · 240+ Exercises · 12 Capstones)

| Level | Title | Modules | Focus Areas |
| --- | --- | --- | --- |
| **L1** | Internet, Networking & API Foundations | `M1–M10` | APIs, packets, client-server, DNS/URLs, TCP/UDP/QUIC, TLS, HTTP |
| **L2** | Complete REST API Fundamentals | `M11–M20` | Resources, HTTP methods, status codes, headers, content negotiation, HATEOAS |
| **L3** | Backend API Development | `M21–M30` | Routing, validation, SQLite/PostgreSQL, pagination, filtering, transactions |
| **L4** | API Authentication, Authorization & Security | `M31–M40` | Sessions, JWT, OAuth 2.0/PKCE, RBAC/ABAC, HMAC, SSRF, rate limiting |
| **L5** | Advanced REST API Engineering | `M41–M50` | ETags/If-Match, Idempotency-Key, RFC 9457 errors, versioning, caching |
| **L6** | API Documentation, DX & Testing | `M51–M60` | OpenAPI 3.1, contract testing, mocking, SDKs, integration & E2E suites |
| **L7** | All Major API Architectural Styles | `M61–M70` | GraphQL, gRPC/Protobuf, SOAP/XML, JSON-RPC, webhooks, BFF |
| **L8** | Real-Time & Event-Driven APIs | `M71–M80` | WebSockets (RFC 6455), SSE, long polling, message queues, outbox pattern |
| **L9** | Microservices & Distributed API Systems | `M81–M90` | API gateways, service mesh, Sagas, circuit breakers, distributed tracing |
| **L10** | Performance, Caching & High Scale | `M91–M100` | Redis cache-aside, CDNs, HTTP/2 & HTTP/3, load balancing, batching |
| **L11** | Production Monitoring, SRE & Governance | `M101–M110` | SLIs/SLOs, p95/p99 tail latency, OpenTelemetry, canary rollouts |
| **L12** | Enterprise Capstone & Mastery | `M111–M120` | Multi-tenant SaaS, fintech ledger, streaming telemetry, platform design |

---

## Platform Directory (29 Routes)

| Group | Routes & Descriptions |
| --- | --- |
| **Curriculum (5)** | `/` (Guided 2.5D Lesson), `/roadmap` (12-Level Roadmap with quick jump), `/modules` (Filterable 120-Module Catalog + `/modules/[slug]`), `/rest-mastery` (RFC 9110 / RFC 5789 Matrix), `/projects` (12 Capstones linked directly to module slugs) |
| **Interactive Labs (8)** | `/playground` (Live HTTP Client + Assertions + cURL), `/visual-lab` (**Diagram lessons** — 17 distinct families), `/2.5d-world` (**Architecture layers** — 7 semantic layers; `/3d-world` redirects here), `/database-explorer` (Live Store Inspector & Reset), `/coding-lab` (Isolated JS/TS/HTTP Runner), `/command-lab` (HTTP CLI + Standard cURL Export), `/architecture-builder` (**Build a topology** Simulator), `/debugging` (6 Incident Scenarios) |
| **Specialized Labs (8)** | `/architecture-explorer` (**Compare API styles** — REST vs GraphQL vs gRPC vs SOAP), `/labs/graphql` (Field Selection, Aliases & Variables), `/labs/grpc` (Connect-JSON & Proto3), `/labs/websocket` (RFC 6455 Close Codes `1000`/`1006`), `/labs/webhooks` (HMAC-SHA256 Dispatch & Labeled History), `/labs/auth` (JWT + Refresh Rotation + RBAC), `/labs/security` (SSRF / Rate Limit / Schema Validation), `/labs/monitoring` (Live Runtime Telemetry SLIs) |
| **Reference & Learner (8)** | `/encyclopedia` (RFC-grounded Reference), `/glossary` (Searchable Terms + Encyclopedia Links), `/interview-prep` (120 Questions with `1–40`→`120` Pagination), `/progress` (Dashboard), `/bookmarks`, `/notes`, `/docs` (Live OpenAPI 3.1.0 Spec), `/settings` (Depth, Reduced Motion, Backend URL, Reset) |

---

## Backend API Endpoints

- **Health & Specs:** `GET /api/health`, `GET /api/openapi.json` (OpenAPI 3.1.0), `GET /api/grpc/proto`
- **REST & Transactions:** `GET/POST /api/v1/products`, `GET/PATCH/DELETE /api/v1/products/:id` (with `ETag` / `If-Match` `412`), `POST /api/v1/orders` (transactional + `Idempotency-Key`), `GET/POST /api/v1/sandbox/state|reset`
- **Auth & Security:** `POST /api/v1/auth/login`, `POST /api/v1/auth/refresh` (rotation + reuse detection), `GET /api/v1/auth/me`, `GET /api/v1/admin/audit` (RBAC `401`/`403`)
- **Protocols:** `POST /graphql` (GraphQL with selection sets, root/field aliases & variables), `POST /api/grpc/inventory.InventoryService/GetStock`, `GET /api/grpc/inventory.InventoryService/WatchStock`, `POST /api/soap`, `POST /api/jsonrpc`, `GET /api/v1/sse/stream`, `POST /api/v1/webhooks/dispatch`, `GET /api/v1/webhooks/deliveries`, `GET /api/v1/monitoring/metrics`, `GET /api/v1/architecture/compare`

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
│   └── e2e.spec.mjs         # Playwright E2E, directory popover, GraphQL, WebSocket, capstone & responsive suite
├── docs/
│   ├── screenshots/         # Playwright-captured visual evidence across desktop & mobile viewports
│   └── ...                  # Audits and design-system documentation
├── LICENSE                  # MIT License
└── package.json             # npm workspaces root
```

---

## Quick Start & Verification

### Prerequisites
- **Node.js** `>= 22.0.0` (verified with `node:sqlite` support)
- **npm** `>= 10`

### Local Development
```bash
npm install
npm run typecheck
npm run build
npm test
npm run dev
```
- **Frontend (`apps/web`):** `http://localhost:3000`
- **Standalone Backend (`apps/api`):** `http://localhost:4000` (`ws://localhost:4000/ws`)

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

> **Serverless vs. Persistent Hosting:** On Vercel serverless deployments, REST, GraphQL, Connect-JSON, SSE (`/api/v1/sse/stream`), and OpenAPI endpoints run via same-origin Next.js route handlers. Full persistent RFC 6455 `/ws` WebSocket upgrades and `node:sqlite` file persistence run on the standalone `apps/api` server (`port 4000`).

---

## Credits, References & Standards Acknowledgements

- **Designed to Scale** (`https://designed-to-scale.vercel.app/`, by **`@DilumaSanjaya`**): Primary pedagogical and visual design inspiration for step-driven isometric architectural storytelling, warm paper editorial aesthetic, progressive topology expansion, foreground elbow routing, and the 10-step *How a Request Travels* / *Latency & Throughput* teaching sequences. All SVG artwork, isometric projection math, step definitions, and application source code in API Universe were authored independently without copying proprietary source code or assets.
- **GitHub Universe** (`https://github-universe-omega.vercel.app/`): Reference inspiration for structured multi-module technical curriculum organization and interactive engineering lab workflows.
- **Protocol & Engineering Standards:**
  - **IETF RFC 9110** — *HTTP Semantics* (§9.2.1 Safe Methods, §9.3.1 GET request content semantics, §13 Conditional Requests / ETags)
  - **IETF RFC 5789** — *PATCH Method for HTTP* (§2 Idempotency & conditional `If-Match` / `Content-Location` caching)
  - **IETF RFC 6455** — *The WebSocket Protocol* (§7.4.1 Status Codes `1000` Normal Closure vs. `1006` Abnormal Closure)
  - **IETF RFC 9457** — *Problem Details for HTTP APIs*
  - **OpenAPI Specification 3.1.0**, **GraphQL Specification (October 2021)**, **Protocol Buffers / Connect-JSON**, **OAuth 2.0 / PKCE / JWT (RFC 7519)**, and **OWASP API Security Top 10**

---

## License & Third-Party Verification

API Universe is licensed under the **MIT License** — see [`LICENSE`](LICENSE).  
Cross-verified consistent `"license": "MIT"` across the root [`package.json`](package.json) and all four workspace manifests (`apps/api/package.json`, `apps/web/package.json`, `packages/curriculum/package.json`, `packages/design-tokens/package.json`).

### Verified Direct Third-Party Dependency Licenses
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
