# Microscopic 3D API World Architecture & Camera Navigation

Location: `apps/web/src/components/ThreeApiWorld.tsx` (lazy-loaded on `/3d-world`).

- **7 Connected Architectural Layers:**
  1. Global Internet & DNS Routing (Octahedron router silhouette)
  2. Reverse Proxy, Load Balancer & API Gateway (Gate prism)
  3. Domain Services (REST / GraphQL / gRPC)
  4. Application Execution Pipeline (Router → Middleware → Controller → Service → Repo)
  5. HTTP Request & Response Anatomy (Layered envelope)
  6. Cache & Database Transaction Engine (Stacked cylinder database)
  7. Internal Execution Core (JWT HMAC / Token Bucket dodecahedron)
- **Guided Learning Mode vs. Free Exploration Mode:** Explicit toggle prevents camera automation from fighting user orbit/wheel controls.
- **Reliability & A11y:** Adaptive DPR (`<= 2`), `webglcontextlost`/`webglcontextrestored` recovery, complete Three.js geometry/material/renderer disposal on unmount, and automatic 2D equivalent fallback when WebGL is unavailable.
