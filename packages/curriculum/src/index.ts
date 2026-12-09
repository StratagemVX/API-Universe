export * from './types.js';
export * from './capstones.js';
export * from './encyclopedia.js';
export * from './courseMetadata.js';

import { level01Modules } from './levels/level01.js';
import { level02Modules } from './levels/level02.js';
import { level03Modules } from './levels/level03.js';
import { level04Modules } from './levels/level04.js';
import { level05Modules } from './levels/level05.js';
import { level06Modules } from './levels/level06.js';
import { level07Modules } from './levels/level07.js';
import { level08Modules } from './levels/level08.js';
import { level09Modules } from './levels/level09.js';
import { level10Modules } from './levels/level10.js';
import { level11Modules } from './levels/level11.js';
import { level12Modules } from './levels/level12.js';
import type { CurriculumModule, Exercise, LevelInfo } from './types.js';

export const ALL_MODULES: CurriculumModule[] = [
  ...level01Modules,
  ...level02Modules,
  ...level03Modules,
  ...level04Modules,
  ...level05Modules,
  ...level06Modules,
  ...level07Modules,
  ...level08Modules,
  ...level09Modules,
  ...level10Modules,
  ...level11Modules,
  ...level12Modules,
];

export const ALL_LEVELS: LevelInfo[] = [
  { level: 1, title: 'Internet, Networking and API Foundations', description: 'How networks, packets, DNS, TCP/UDP/QUIC, TLS, HTTP, and data formats work from zero prior knowledge.', difficulty: 'beginner', moduleIds: [1,2,3,4,5,6,7,8,9,10] },
  { level: 2, title: 'Complete REST API Fundamentals', description: 'REST constraints, resource URI design, all HTTP methods, content negotiation, and status codes.', difficulty: 'beginner', moduleIds: [11,12,13,14,15,16,17,18,19,20] },
  { level: 3, title: 'Backend API Development', description: 'Servers, routing, layered architecture, middleware, validation, SQL/NoSQL, transactions, and file storage across 9+ frameworks.', difficulty: 'developer', moduleIds: [21,22,23,24,25,26,27,28,29,30] },
  { level: 4, title: 'API Authentication, Authorization and Security', description: 'AuthN vs AuthZ, JWT, OAuth 2.0 + PKCE, OIDC, refresh rotation, RBAC/ABAC, CORS, mTLS, and OWASP API Top 10.', difficulty: 'developer', moduleIds: [31,32,33,34,35,36,37,38,39,40] },
  { level: 5, title: 'Advanced REST API Engineering', description: 'Pagination, filtering, versioning, idempotency, rate limiting, ETags, RFC 9457 errors, bulk APIs, and async LROs.', difficulty: 'developer', moduleIds: [41,42,43,44,45,46,47,48,49,50] },
  { level: 6, title: 'API Documentation, Developer Experience and Testing', description: 'Design-first OpenAPI 3.1, JSON Schema, SDKs, Postman/Bruno, cURL, integration & contract testing, and governance.', difficulty: 'developer', moduleIds: [51,52,53,54,55,56,57,58,59,60] },
  { level: 7, title: 'All Major API Architectural Styles', description: 'SOAP, JSON-RPC, GraphQL queries/mutations/DataLoader, gRPC & Protobuf streaming, Connect RPC, tRPC, and hybrid architectures.', difficulty: 'architect', moduleIds: [61,62,63,64,65,66,67,68,69,70] },
  { level: 8, title: 'Real-Time and Event-Driven APIs', description: 'Polling, WebSockets, SSE, signed Webhooks, backpressure streams, MQTT, AMQP, Kafka, and AsyncAPI.', difficulty: 'architect', moduleIds: [71,72,73,74,75,76,77,78,79,80] },
  { level: 9, title: 'Microservices and Distributed API Systems', description: 'Monolith vs microservices, load balancers, API gateways, BFF, service discovery, Redis, Sagas, circuit breakers, CAP & CQRS.', difficulty: 'architect', moduleIds: [81,82,83,84,85,86,87,88,89,90] },
  { level: 10, title: 'Production API Engineering and DevOps', description: 'Environments, secrets, Docker, CI/CD, serverless vs containers, Kubernetes HPA, OpenTelemetry, load testing, SLOs, and canary rollouts.', difficulty: 'architect', moduleIds: [91,92,93,94,95,96,97,98,99,100] },
  { level: 11, title: 'Specialized APIs and Industry Integrations', description: 'Browser APIs, OS syscalls, Cloud APIs, GitHub, Payments, GeoJSON, Notifications, AI/RAG, MCP tool calling, and IoT/Healthcare.', difficulty: 'developer', moduleIds: [101,102,103,104,105,106,107,108,109,110] },
  { level: 12, title: 'API Architecture and Engineering Capstone Projects', description: 'End-to-end engineering capstones from Student REST APIs to Enterprise Distributed Platforms.', difficulty: 'architect', moduleIds: [111,112,113,114,115,116,117,118,119,120] },
];

export function getAllModules(): CurriculumModule[] {
  return ALL_MODULES;
}

export function getModuleBySlug(slug: string): CurriculumModule | undefined {
  return ALL_MODULES.find((m) => m.slug === slug);
}

export function getModuleById(id: number): CurriculumModule | undefined {
  return ALL_MODULES.find((m) => m.id === id);
}

export function getAllExercises(): Exercise[] {
  return ALL_MODULES.flatMap((m) => m.exercises);
}

export function searchCurriculum(query: string, difficulty?: string): CurriculumModule[] {
  const q = query.trim().toLowerCase();
  return ALL_MODULES.filter((m) => {
    const diffMatch = !difficulty || difficulty === 'all' || m.difficulty === difficulty;
    if (!q) return diffMatch;
    const textMatch =
      m.title.toLowerCase().includes(q) ||
      m.simpleExplanation.toLowerCase().includes(q) ||
      m.formalDefinition.toLowerCase().includes(q) ||
      m.levelTitle.toLowerCase().includes(q);
    return diffMatch && textMatch;
  });
}
