import type {
  AuthoritativeLink,
  CodeExample,
  ComparisonRow,
  CurriculumModule,
  DiagramStep,
  DiagramType,
  DifficultyLevel,
  Exercise,
  InterviewQuestion,
  LiveRequestPreset,
  MistakeItem,
  QuizQuestion,
} from '../types.js';
import { MODULE_SHORT_TITLES } from '../courseMetadata.js';

export interface ModuleSeed {
  id: number;
  slug: string;
  level: number;
  levelTitle: string;
  title: string;
  shortTitle?: string;
  difficulty: DifficultyLevel;
  estimatedMinutes?: number;
  prerequisites?: number[];
  predictionQuestion?: {
    question: string;
    answer: string;
  };
  learningObjectives?: string[];
  problemStatement: string;
  whyExistingFail: string;
  simpleExplanation: string;
  analogy: {
    domain: 'restaurant' | 'library' | 'online-shopping' | 'railway-booking' | 'college-management' | 'engineering';
    title: string;
    narrative: string;
  };
  formalDefinition: string;
  modes: {
    beginner: string;
    developer: string;
    architect: string;
  };
  diagramType: DiagramType;
  diagramSteps?: DiagramStep[];
  syntaxAndImplementation?: CodeExample[];
  liveRequestPreset?: LiveRequestPreset;
  expectedOutputSample?: string;
  internalProcessInspection?: string;
  commonMistakes?: MistakeItem[];
  failureHandling?: string;
  advantages?: string[];
  disadvantages?: string[];
  comparisons?: {
    alternativeName: string;
    rows: ComparisonRow[];
  };
  productionUseCases?: string[];
  guidedPractice?: string;
  independentPractice?: string;
  exercises: Exercise[];
  quiz?: QuizQuestion[];
  interviewQuestions?: InterviewQuestion[];
  summary?: string[];
  authoritativeLinks?: AuthoritativeLink[];
  nextModuleSlug: string | null;
}

function generateTopicDiagramSteps(seed: ModuleSeed): DiagramStep[] {
  const s = `${seed.slug} ${seed.title}`.toLowerCase();

  // 1. DNS & IP Resolution
  if (s.includes('dns') || s.includes('ip-addresses')) {
    return [
      { id: 'dns-1', stepNumber: 1, actor: 'Browser', target: 'OS DNS Cache', label: 'Check Local DNS Cache', detail: 'Browser checks local host cache for api.example.com before touching the network.', whyItMatters: 'Cached entries resolve in <1ms with zero network round-trips.', operation: 'CACHE_LOOKUP', inputPayload: 'Query: api.example.com (A)', outputPayload: 'MISS (TTL expired)', stateChanges: ['+ OS DNS Cache checked', 'Cache: MISS'], metrics: { 'DNS Lookup': '0 ms', Total: '0 ms' }, cameraTarget: 'internet', stateSurface: 'neutral' },
      { id: 'dns-2', stepNumber: 2, actor: 'OS DNS Cache', target: 'Recursive Resolver', label: 'Query ISP/Recursive Resolver', detail: 'OS sends UDP/53 query to recursive resolver (e.g. 1.1.1.1 / 8.8.8.8).', whyItMatters: 'Recursive resolvers walk the global DNS tree on your behalf.', operation: 'UDP_QUERY', inputPayload: 'UDP:53 ? api.example.com A', outputPayload: 'Forwarding to Root (.)', stateChanges: ['+ Recursive Resolver active'], metrics: { 'DNS Lookup': '6 ms', Total: '6 ms' }, cameraTarget: 'internet', stateSurface: 'processing' },
      { id: 'dns-3', stepNumber: 3, actor: 'Recursive Resolver', target: 'Root & TLD (.com)', label: 'Root & .com TLD Referral', detail: 'Root server refers to .com TLD; TLD refers to authoritative nameserver.', whyItMatters: 'Hierarchical delegation scales DNS to billions of domains.', operation: 'REFERRAL', inputPayload: 'NS lookup .com -> example.com', outputPayload: 'NS: ns1.example.com', stateChanges: ['+ Root & TLD referral'], metrics: { 'DNS Lookup': '14 ms', Total: '14 ms' }, cameraTarget: 'internet', stateSurface: 'processing' },
      { id: 'dns-4', stepNumber: 4, actor: 'Recursive Resolver', target: 'Authoritative NS', label: 'Authoritative IP & TTL', detail: 'Authoritative server returns A record 203.0.113.42 with TTL=300s.', whyItMatters: 'TTL controls how long clients cache the IP before re-querying.', operation: 'DNS_RESPONSE', inputPayload: 'A? api.example.com', outputPayload: '203.0.113.42 (TTL 300s)', stateChanges: ['+ Authoritative NS', '+ Resolved: 203.0.113.42', '+ TTL: 300s'], metrics: { 'DNS Lookup': '22 ms', Total: '22 ms' }, cameraTarget: 'gateway', stateSurface: 'success' },
      { id: 'dns-5', stepNumber: 5, actor: 'Browser', target: 'API Server (203.0.113.42:443)', label: 'Connect to Resolved IP:Port', detail: 'Browser opens TCP+TLS socket to 203.0.113.42 on port 443 and sends HTTP.', whyItMatters: 'Ports multiplex multiple services on a single IP host.', operation: 'CONNECT', inputPayload: 'TCP 203.0.113.42:443', outputPayload: 'Socket Established', stateChanges: ['+ Socket connected to :443'], metrics: { 'DNS Lookup': '22 ms', Connect: '18 ms', Total: '40 ms' }, cameraTarget: 'services', stateSurface: 'positive' },
    ];
  }

  // 2. Packet Switching & Internet Networking
  if (s.includes('how-the-internet-works') || s.includes('tcp-udp-quic')) {
    return [
      { id: 'net-1', stepNumber: 1, actor: 'Application', target: 'Transport (TCP/QUIC)', label: 'Segment Application Payload', detail: 'Large JSON payload is divided into MTU-sized segments (~1460B) with sequence numbers.', whyItMatters: 'Segmentation lets shared links interleave traffic fairly.', operation: 'SEGMENT', inputPayload: '4,200B HTTP Payload', outputPayload: '3 TCP Segments (SEQ 1..3)', stateChanges: ['+ 3 numbered segments created'], metrics: { Segments: '3', Overhead: '60 B' }, cameraTarget: 'internet', stateSurface: 'processing' },
      { id: 'net-2', stepNumber: 2, actor: 'Transport (TCP/QUIC)', target: 'Network Router', label: 'IP Encapsulation & Hop 1', detail: 'IP header (src/dst IP) wraps each segment into an IP packet forwarded by local router.', whyItMatters: 'Routers inspect only the IP header, never the application payload.', operation: 'IP_FORWARD', inputPayload: 'IP Packet #1 (TTL 64)', outputPayload: 'Forwarded -> IXP', stateChanges: ['+ Hop 1 Router', 'TTL: 64 -> 63'], metrics: { Hops: '1', RTT: '4 ms' }, cameraTarget: 'internet', stateSurface: 'neutral' },
      { id: 'net-3', stepNumber: 3, actor: 'Network Router', target: 'Backbone Router', label: 'Multi-Hop Autonomous Routing', detail: 'Packets traverse BGP autonomous systems; packet #2 may take an alternate path.', whyItMatters: 'Packet switching routes around link failures dynamically.', operation: 'BGP_ROUTE', inputPayload: 'Packets #1, #2, #3', outputPayload: 'Arriving out-of-order (#1, #3, #2)', stateChanges: ['+ Backbone AS hop', 'Out-of-order arrival simulated'], metrics: { Hops: '6', RTT: '18 ms' }, cameraTarget: 'internet', stateSurface: 'warning' },
      { id: 'net-4', stepNumber: 4, actor: 'Backbone Router', target: 'Receiver Transport', label: 'Reassembly & Acknowledgment', detail: 'Receiver transport buffers #3 until #2 arrives, reassembles in order, and sends ACK.', whyItMatters: 'TCP guarantees ordered byte delivery; UDP skips reassembly for lower latency.', operation: 'Reassemble segments in order & send ACK', inputPayload: 'Segments #1, #3, #2', outputPayload: 'ACK 4201 · 4,200 bytes in order', stateChanges: ['+ Reassembled 4,200B stream', '+ ACK 4201 sent'], metrics: { Hops: '6', RTT: '24 ms', Loss: '0%' }, cameraTarget: 'services', stateSurface: 'success' },
    ];
  }

  // 3. OAuth / JWT / Auth / Security
  if (seed.diagramType === 'auth-flow' || s.includes('oauth') || s.includes('jwt') || s.includes('auth')) {
    return [
      { id: 'auth-1', stepNumber: 1, actor: 'Client App', target: 'Authorization Server', label: 'Auth Request + PKCE Challenge', detail: 'Client redirects user with response_type=code, state, and SHA-256 code_challenge.', whyItMatters: 'PKCE prevents intercepted authorization codes from being exchanged by attackers.', operation: 'AUTH_REQUEST', inputPayload: 'GET /authorize?code_challenge=S256...', outputPayload: 'Login & Consent Prompt', stateChanges: ['+ PKCE verifier stored locally'], metrics: { Step: '1/4', Security: 'PKCE S256' }, cameraTarget: 'exec-core', stateSurface: 'processing' },
      { id: 'auth-2', stepNumber: 2, actor: 'Resource Owner', target: 'Authorization Server', label: 'Authenticate & Grant Scopes', detail: 'User verifies credentials and approves requested scopes (e.g. read:orders).', whyItMatters: 'User never shares their raw password with the third-party app.', operation: 'USER_CONSENT', inputPayload: 'Consent: read:orders', outputPayload: '302 Redirect ?code=auth_9f2a', stateChanges: ['+ Short-lived Auth Code issued'], metrics: { Step: '2/4', TTL: '60s' }, cameraTarget: 'exec-core', stateSurface: 'positive' },
      { id: 'auth-3', stepNumber: 3, actor: 'Client App', target: 'Token Endpoint', label: 'Exchange Code + Verifier for JWT', detail: 'Client POSTs code + raw code_verifier; server verifies SHA256(verifier) == challenge.', whyItMatters: 'Issues short-lived signed JWT access token + rotatable refresh token.', operation: 'TOKEN_EXCHANGE', inputPayload: 'code=auth_9f2a&code_verifier=...', outputPayload: '200 OK { accessToken, refreshToken }', stateChanges: ['+ Signed HS256/RS256 JWT issued'], metrics: { Step: '3/4', Exp: '900s' }, cameraTarget: 'exec-core', stateSurface: 'success' },
      { id: 'auth-4', stepNumber: 4, actor: 'Client App', target: 'Resource API', label: 'Verify Signature & RBAC Policy', detail: 'Resource API validates JWT signature, exp claim, and object ownership (401 vs 403).', whyItMatters: 'Authentication (401) and Authorization (403) must both be enforced server-side.', operation: 'AUTHZ_CHECK', inputPayload: 'Authorization: Bearer eyJ...', outputPayload: '200 OK (Claims Verified)', stateChanges: ['+ Signature verified', '+ RBAC/BOLA passed'], metrics: { Verify: '0.2 ms', Status: '200 OK' }, cameraTarget: 'pipeline', stateSurface: 'success' },
    ];
  }

  // 4. GraphQL
  if (seed.diagramType === 'graphql-resolver' || s.includes('graphql')) {
    return [
      { id: 'gql-1', stepNumber: 1, actor: 'Client', target: 'GraphQL Parser', label: 'Parse Query & Coerce Variables', detail: 'Server parses selection set and validates $variables against SDL types.', whyItMatters: 'Catches invalid fields and bad variable types before touching resolvers.', operation: 'PARSE_VALIDATE', inputPayload: 'query($id: Int!) { product(id: $id) { id name } }', outputPayload: 'Validated AST', stateChanges: ['+ AST parsed & schema-validated'], metrics: { Parse: '0.4 ms' }, cameraTarget: 'services', stateSurface: 'processing' },
      { id: 'gql-2', stepNumber: 2, actor: 'GraphQL Parser', target: 'Resolver Tree', label: 'Execute Root & Field Resolvers', detail: 'Root resolver fetches product; DataLoader batches nested child keys to avoid N+1 SQL.', whyItMatters: 'DataLoader collapses 50 child lookups into 1 SQL IN(...) query.', operation: 'RESOLVE_BATCH', inputPayload: 'product(id: 1)', outputPayload: 'Batched Key Load [1]', stateChanges: ['+ DataLoader batch scheduled'], metrics: { Queries: '1 (Batched)' }, cameraTarget: 'wire-db', stateSurface: 'database' },
      { id: 'gql-3', stepNumber: 3, actor: 'Resolver Tree', target: 'Client', label: 'Shape Exact Selection Set', detail: 'Only requested fields (id, name) are serialized into {"data": {...}}.', whyItMatters: 'Eliminates over-fetching on bandwidth-constrained mobile clients.', operation: 'SERIALIZE_RESPONSE', inputPayload: '{ id, name, price, stock }', outputPayload: '200 OK { data: { product: { id, name } } }', stateChanges: ['+ Over-fetched fields stripped'], metrics: { Size: '68 B', Status: '200 OK' }, cameraTarget: 'http-msg', stateSurface: 'success' },
    ];
  }

  // 5. gRPC & Protobuf
  if (seed.diagramType === 'grpc-streaming' || s.includes('grpc')) {
    return [
      { id: 'grpc-1', stepNumber: 1, actor: 'gRPC Client', target: 'Protobuf Encoder', label: 'Encode Binary Field Tags (.proto3)', detail: 'Message fields are encoded using numeric tags (1: product_id) instead of text keys.', whyItMatters: 'Cuts payload size by 2–5x compared to JSON.', operation: 'PROTO_ENCODE', inputPayload: '{ product_id: 1 }', outputPayload: '5B length-prefix + 2B varint', stateChanges: ['+ Binary frame encoded'], metrics: { Wire: '7 B' }, cameraTarget: 'http-msg', stateSurface: 'processing' },
      { id: 'grpc-2', stepNumber: 2, actor: 'Protobuf Encoder', target: 'HTTP/2 Stream', label: 'Multiplex over HTTP/2 Stream', detail: 'POST /inventory.InventoryService/GetStock sent with deadline grpc-timeout.', whyItMatters: 'Multiple concurrent RPCs share one TCP+TLS connection without head-of-line blocking.', operation: 'H2_FRAME', inputPayload: 'HTTP/2 Stream #5 DATA', outputPayload: 'Stream #5 -> Server', stateChanges: ['+ HTTP/2 stream #5 active'], metrics: { Stream: '#5', Deadline: '2s' }, cameraTarget: 'services', stateSurface: 'neutral' },
      { id: 'grpc-3', stepNumber: 3, actor: 'InventoryService', target: 'gRPC Client', label: 'Return Response + grpc-status Trailer', detail: 'Server streams binary response frame(s) and closes with trailing header grpc-status: 0.', whyItMatters: 'Trailers report final RPC status even after streaming frames begin.', operation: 'GRPC_STATUS', inputPayload: 'StockResponse(stock=25)', outputPayload: 'DATA + HEADERS(grpc-status: 0)', stateChanges: ['+ grpc-status: 0 (OK)'], metrics: { Latency: '1.8 ms', Savings: '68%' }, cameraTarget: 'services', stateSurface: 'success' },
    ];
  }

  // 6. WebSockets, SSE, Webhooks, Queues
  if (seed.diagramType === 'websocket-connection' || seed.diagramType === 'message-queue' || s.includes('websocket') || s.includes('sse') || s.includes('kafka') || s.includes('webhook')) {
    return [
      { id: 'rt-1', stepNumber: 1, actor: 'Producer / Client', target: 'Channel / Broker', label: 'Establish Channel or Publish Event', detail: 'Connection upgrades (101 Switching Protocols) or producer appends partitioned event.', whyItMatters: 'Decouples event emission from synchronous request-response blocking.', operation: 'PUBLISH_OR_UPGRADE', inputPayload: 'Upgrade: websocket / Event(OrderCreated)', outputPayload: '101 Switching Protocols / Offset #42', stateChanges: ['+ Channel active / Offset assigned'], metrics: { State: 'OPEN', Offset: '#42' }, cameraTarget: 'services', stateSurface: 'processing' },
      { id: 'rt-2', stepNumber: 2, actor: 'Channel / Broker', target: 'Subscriber / Consumer', label: 'Deliver Frame with Signature / ID', detail: 'Broker pushes frame (SSE id:, WS frame, or HMAC-SHA256 webhook POST) to subscriber.', whyItMatters: 'Event IDs and HMAC signatures enable replay protection and idempotent handling.', operation: 'PUSH_DELIVERY', inputPayload: 'HMAC-SHA256 + Event #42', outputPayload: '200 OK / Consumer ACK', stateChanges: ['+ Frame delivered & acknowledged'], metrics: { Delivery: '4 ms', Lag: '0' }, cameraTarget: 'pipeline', stateSurface: 'success' },
    ];
  }

  // 7. Cache Behavior & ETags
  if (seed.diagramType === 'cache-behavior' || s.includes('cache') || s.includes('etag')) {
    return [
      { id: 'cache-1', stepNumber: 1, actor: 'Client', target: 'Cache / Edge', label: 'Conditional Request (If-None-Match)', detail: 'Client sends GET /api/v1/products/1 with If-None-Match: "v1-1".', whyItMatters: 'Allows server/CDN to skip transferring unchanged JSON bodies.', operation: 'CONDITIONAL_GET', inputPayload: 'If-None-Match: "v1-1"', outputPayload: 'Lookup Key: products:1', stateChanges: ['+ ETag validator checked'], metrics: { Lookup: '0.5 ms' }, cameraTarget: 'gateway', stateSurface: 'processing' },
      { id: 'cache-2', stepNumber: 2, actor: 'Cache / Edge', target: 'Client', label: 'Cache HIT → 304 Not Modified', detail: 'ETag matches current version; server returns 304 with empty body, skipping DB.', whyItMatters: 'Saves database CPU and mobile bandwidth simultaneously.', operation: 'CACHE_HIT_304', inputPayload: 'ETag == "v1-1"', outputPayload: '304 Not Modified (0 B body)', stateChanges: ['+ DB lookup skipped!'], metrics: { 'DB Queries': '0', Saved: '100% body' }, cameraTarget: 'http-msg', stateSurface: 'success' },
    ];
  }

  // 8. Database Transactions, ACID, Sagas
  if (seed.diagramType === 'database-transaction' || s.includes('transaction') || s.includes('saga') || s.includes('order')) {
    return [
      { id: 'db-1', stepNumber: 1, actor: 'Order Service', target: 'SQLite / PostgreSQL', label: 'BEGIN IMMEDIATE Transaction', detail: 'Service opens an ACID transaction before checking or modifying inventory.', whyItMatters: 'Prevents concurrent buyers from reading stale stock.', operation: 'TX_BEGIN', inputPayload: 'BEGIN IMMEDIATE', outputPayload: 'Write Lock Acquired', stateChanges: ['+ Transaction open'], metrics: { Isolation: 'SERIALIZABLE' }, cameraTarget: 'wire-db', stateSurface: 'processing' },
      { id: 'db-2', stepNumber: 2, actor: 'SQLite / PostgreSQL', target: 'Products Table', label: 'Atomic Conditional Stock Update', detail: 'UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?.', whyItMatters: 'Guarantees stock never drops below zero even under concurrent requests.', operation: 'ATOMIC_UPDATE', inputPayload: 'id=1, qty=1 (stock 25 >= 1)', outputPayload: '1 row updated (stock -> 24)', stateChanges: ['stock: 25 -> 24'], metrics: { Changes: '1 row' }, cameraTarget: 'wire-db', stateSurface: 'database' },
      { id: 'db-3', stepNumber: 3, actor: 'SQLite / PostgreSQL', target: 'Orders + Outbox', label: 'Insert Order & Outbox Event → COMMIT', detail: 'Order row and OrderCreated outbox event commit together atomically (or ROLLBACK -> 409).', whyItMatters: 'Eliminates dual-write anomalies between database and event bus.', operation: 'TX_COMMIT', inputPayload: 'INSERT order + outbox -> COMMIT', outputPayload: '201 Created (Order #3)', stateChanges: ['+ Order #3 committed', '+ Outbox event committed'], metrics: { Duration: '1.9 ms', Status: 'COMMIT' }, cameraTarget: 'wire-db', stateSurface: 'success' },
    ];
  }

  // 9. Resilience, Retries, Circuit Breakers, Load Balancing, CI/CD
  if (seed.diagramType === 'retry-timeout' || seed.diagramType === 'load-balancing' || seed.diagramType === 'deployment-pipeline') {
    return [
      { id: 'res-1', stepNumber: 1, actor: 'Caller / Ingress', target: 'Circuit Breaker / LB', label: 'Health & Breaker State Check', detail: 'Gateway checks upstream readiness (/api/ready) and Circuit Breaker state (CLOSED).', whyItMatters: 'Routes around unhealthy pods before user requests fail.', operation: 'HEALTH_CHECK', inputPayload: 'Probe /api/ready', outputPayload: 'State: CLOSED (Healthy)', stateChanges: ['+ Healthy upstream selected'], metrics: { Breaker: 'CLOSED' }, cameraTarget: 'gateway', stateSurface: 'positive' },
      { id: 'res-2', stepNumber: 2, actor: 'Circuit Breaker / LB', target: 'Downstream Service', label: 'Timeout & Jittered Retry Guard', detail: 'Applies strict 2000ms deadline; on transient 503, retries idempotent call with jitter.', whyItMatters: 'Random jitter prevents synchronized retry storms.', operation: 'BOUNDED_CALL', inputPayload: 'Deadline: 2000ms', outputPayload: '503 -> Open Breaker (Fail-Fast <1ms)', stateChanges: ['Breaker: CLOSED -> OPEN on 5 failures'], metrics: { FailFast: '0.4 ms' }, cameraTarget: 'services', stateSurface: 'warning' },
    ];
  }

  // 10. Default HTTP / REST Method-Aware Lifecycle (for REST & Foundation modules)
  const method = seed.liveRequestPreset?.method ?? 'GET';
  const reqPath = seed.liveRequestPreset?.path ?? '/api/v1/products';
  const hasBody = method === 'POST' || method === 'PUT' || method === 'PATCH';
  const isHealth = reqPath === '/api/health';
  const okStatus = method === 'POST' ? '201 Created' : method === 'DELETE' ? '204 No Content' : '200 OK';

  return [
    {
      id: 'http-1',
      stepNumber: 1,
      actor: 'Client',
      target: 'API Server',
      label: `Construct ${method} ${reqPath}`,
      detail: hasBody
        ? `Client builds ${method} ${reqPath} with Content-Type: application/json and a JSON request body.`
        : `Client prepares ${method} ${reqPath} with Accept: application/json and no request body.`,
      whyItMatters: 'HTTP method declares safety and idempotency semantics upfront.',
      operation: `HTTP_${method}`,
      inputPayload: `${method} ${reqPath} HTTP/1.1`,
      outputPayload: 'Request leaves client port',
      stateChanges: [`+ Request ${method} ${reqPath}`],
      metrics: { Method: method, Timing: 'Simulated' },
      cameraTarget: 'http-msg',
      stateSurface: 'processing',
    },
    {
      id: 'http-2',
      stepNumber: 2,
      actor: 'API Server',
      target: 'API Server',
      label: 'Route Match & Validation',
      detail: hasBody
        ? `API Server matches ${method} ${reqPath} in the router, checks Content-Type, and validates the JSON body.`
        : `API Server matches ${method} ${reqPath} in the router and validates headers and path/query parameters (no body to parse).`,
      whyItMatters: 'Rejects unknown routes (404) or malformed input (400/415) before running handler logic.',
      operation: 'ROUTE_VALIDATE',
      inputPayload: hasBody ? 'Headers + JSON Body' : 'Headers + Path/Query',
      outputPayload: `Matched ${method} ${reqPath}`,
      stateChanges: ['+ Route matched inside server', hasBody ? '+ Schema valid' : '+ Headers & params valid'],
      metrics: { 'Sim Parse': '0.6 ms' },
      cameraTarget: 'pipeline',
      stateSurface: 'neutral',
    },
    {
      id: 'http-3',
      stepNumber: 3,
      actor: 'API Server',
      target: 'API Server',
      label: isHealth
        ? 'Run Health Handler'
        : method === 'HEAD'
          ? 'Compute Response Headers'
          : hasBody || method === 'DELETE'
            ? 'Execute Domain State Transition'
            : 'Read & Format Resource',
      detail: isHealth
        ? 'Health handler checks process liveness and produces { "status": "healthy" }.'
        : method === 'HEAD'
          ? 'Computes response headers (ETag, Content-Length, Content-Type) with no response body.'
          : hasBody || method === 'DELETE'
            ? `Handler applies ${method} business rules to ${reqPath} and prepares ${okStatus}.`
            : `Handler reads the resource state for ${reqPath} and formats the JSON payload.`,
      whyItMatters: 'Separates transport routing from reusable domain logic and response formatting.',
      operation: 'SERVER_HANDLE',
      inputPayload: isHealth ? 'Health check probe' : `Matched ${method} ${reqPath}`,
      outputPayload: isHealth ? 'status = "healthy"' : method === 'HEAD' ? `${okStatus} (No body)` : okStatus,
      stateChanges: [isHealth ? '+ status: "healthy" prepared' : '+ Response payload prepared'],
      metrics: { 'Sim Exec': '2.1 ms' },
      cameraTarget: 'services',
      stateSurface: 'database',
    },
    {
      id: 'http-4',
      stepNumber: 4,
      actor: 'API Server',
      target: 'Client',
      label: 'Deliver Response & Headers',
      detail: method === 'HEAD'
        ? 'API Server returns 200 OK with Content-Length/ETag headers and no response body.'
        : isHealth
          ? 'API Server serializes 200 OK with { "status": "healthy" }, Content-Type, and X-Request-Id back to the Client.'
          : `API Server serializes ${okStatus} with Content-Type, Cache-Control, and X-Request-Id back to the Client.`,
      whyItMatters: 'Self-descriptive headers drive client caching, retries, and observability.',
      operation: 'HTTP_RESPONSE',
      inputPayload: isHealth ? '200 OK · {"status":"healthy"}' : `${okStatus} + Headers`,
      outputPayload: method === 'HEAD' ? `${okStatus} (No response body)` : okStatus,
      stateChanges: ['+ Response arrived at Client'],
      metrics: { 'Sim Total': '4.2 ms' },
      cameraTarget: 'http-msg',
      stateSurface: 'success',
    },
  ];
}

export function buildModule(seed: ModuleSeed): CurriculumModule {
  const steps = seed.diagramSteps ?? generateTopicDiagramSteps(seed);
  const firstEx = seed.exercises[0];
  const method = seed.liveRequestPreset?.method ?? 'GET';
  const path = seed.liveRequestPreset?.path ?? '/api/v1/products';

  return {
    id: seed.id,
    slug: seed.slug,
    level: seed.level,
    levelTitle: seed.levelTitle,
    title: seed.title,
    shortTitle: seed.shortTitle ?? MODULE_SHORT_TITLES[seed.id] ?? seed.title,
    difficulty: seed.difficulty,
    estimatedMinutes: seed.estimatedMinutes ?? 25,
    prerequisites: seed.prerequisites ?? (seed.id > 1 ? [seed.id - 1] : []),
    predictionQuestion: seed.predictionQuestion ?? {
      question: `Before running the diagram: in ${seed.title.split('—')[0].trim()}, what breaks if you skip this mechanism?`,
      answer: `${seed.whyExistingFail} ${seed.simpleExplanation}`,
    },
    learningObjectives: seed.learningObjectives ?? [
      `Trace how ${seed.title.split('—')[0].trim()} operates step-by-step in the 2.5D diagram`,
      firstEx ? firstEx.objective : `Execute ${method} ${path} and inspect the live response`,
      `Verify understanding with the interactive exercise and knowledge check`,
    ],
    problemStatement: seed.problemStatement,
    whyExistingFail: seed.whyExistingFail,
    simpleExplanation: seed.simpleExplanation,
    analogy: seed.analogy,
    formalDefinition: seed.formalDefinition,
    modes: seed.modes,
    diagramType: seed.diagramType,
    diagramSteps: steps,
    syntaxAndImplementation: seed.syntaxAndImplementation ?? [
      {
        language: 'bash',
        label: 'cURL',
        code: `curl -i -X ${method} "${path}"`,
      },
      {
        language: 'typescript',
        label: 'TypeScript (Fetch)',
        code: `const res = await fetch('${path}', { method: '${method}' });\nconst data = res.status === 204 ? null : await res.json();\nconsole.log(res.status, data);`,
      },
    ],
    liveRequestPreset: seed.liveRequestPreset ?? {
      method: 'GET',
      path: '/api/v1/products',
      description: `Execute a live request demonstrating ${seed.title}.`,
    },
    expectedOutputSample:
      seed.expectedOutputSample ??
      `HTTP/1.1 ${method === 'POST' ? '201 Created' : method === 'DELETE' ? '204 No Content' : '200 OK'}\nContent-Type: application/json\n\n{\n  "status": "verified",\n  "endpoint": "${path}"\n}`,
    internalProcessInspection:
      seed.internalProcessInspection ??
      `${seed.modes.developer} Each stage in the ${steps.length}-step ${seed.diagramType} pipeline records its input/output state transition and correlation ID.`,
    commonMistakes: seed.commonMistakes ?? [
      {
        mistake: firstEx ? `Overlooking "${firstEx.title}" invariants` : 'Omitting explicit contract validation',
        whyItFails: seed.whyExistingFail,
        fix: seed.modes.developer,
      },
      {
        mistake: 'Returning generic 200 OK or 500 Internal Server Error without RFC 9457 details',
        whyItFails: 'Hides actionable diagnostics from clients, caches, and monitoring alerts.',
        fix: 'Emit explicit 4xx/5xx status codes with application/problem+json payloads.',
      },
    ],
    failureHandling:
      seed.failureHandling ??
      `${seed.whyExistingFail} Handle failures explicitly: ${seed.modes.architect}`,
    advantages: seed.advantages ?? [
      seed.simpleExplanation,
      seed.modes.developer,
    ],
    disadvantages: seed.disadvantages ?? [
      seed.modes.architect,
    ],
    comparisons: seed.comparisons ?? {
      alternativeName: 'Ad-hoc Unstructured Alternative',
      rows: [
        { criterion: 'Mechanism', current: seed.simpleExplanation.slice(0, 75), alternative: seed.whyExistingFail.slice(0, 75) },
        { criterion: 'Production Impact', current: seed.modes.developer.slice(0, 75), alternative: 'Fragile under scale or failure' },
      ],
    },
    productionUseCases: seed.productionUseCases ?? [
      seed.problemStatement,
      seed.modes.architect,
    ],
    guidedPractice:
      seed.guidedPractice ??
      `1. Step through the ${steps.length}-step interactive diagram above.\n2. Execute ${method} ${path} against the live sandbox.\n3. Verify the before/after state in the Database Explorer.`,
    independentPractice:
      seed.independentPractice ??
      `Complete both validated exercises below to verify ${seed.title} in practice.`,
    exercises: seed.exercises,
    quiz: seed.quiz ?? [
      {
        id: `q-${seed.id}-1`,
        question: `Why is ${seed.title.split('—')[0].trim()} needed in production API systems?`,
        options: [
          seed.simpleExplanation,
          seed.whyExistingFail,
          'To disable all server-side validation and return 200 OK for every request',
          'To couple database schemas directly to client UI components',
        ],
        correctIndex: 0,
        explanation: `${seed.formalDefinition}`,
      },
    ],
    interviewQuestions: seed.interviewQuestions ?? [
      {
        question:
          path === '/api/health'
            ? 'What does the client observe if GET /api/health returns 503 Service Unavailable, and why should health checks avoid heavy writes?'
            : seed.slug.includes('http-vs-https') || seed.slug.includes('tls')
              ? 'What does HTTPS protect on the wire, and how does a TLS certificate help the client establish the server’s identity?'
              : seed.diagramType === 'auth-flow'
                ? `In ${seed.title.split('—')[0].trim()}, when should the server return 401 Unauthorized versus 403 Forbidden?`
              : seed.diagramType === 'cache-behavior'
                ? `What happens on the wire when a client sends If-None-Match for ${path} and the ETag still matches?`
                : `In ${seed.title.split('—')[0].trim()}, what breaks without this contract (${seed.whyExistingFail.split('.')[0].toLowerCase()}), and how does ${method} ${path} address it?`,
        answer: `${seed.problemStatement} ${seed.formalDefinition} Architecturally: ${seed.modes.architect}`,
      },
    ],
    summary: seed.summary ?? [
      seed.simpleExplanation,
      seed.modes.developer,
    ],
    authoritativeLinks: seed.authoritativeLinks ?? [
      { title: 'RFC 9110 — HTTP Semantics', url: 'https://www.rfc-editor.org/rfc/rfc9110', source: 'IETF' },
      { title: 'MDN Web Docs — HTTP', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP', source: 'MDN' },
    ],
    nextModuleSlug: seed.nextModuleSlug,
  };
}
