# Deployment Guide

- **Frontend (`apps/web`)**: Deployable to Vercel or any Node.js container host (`npm --workspace=@api-universe/web run build && npm --workspace=@api-universe/web run start`). Set `NEXT_PUBLIC_API_URL` to your backend URL.
- **Educational Backend (`apps/api`)**: Deploy on a persistent container platform (Docker, Cloud Run with WebSockets/session affinity, Fly.io, Railway, or Render) because `/ws` WebSockets and background jobs require persistent connections. Do not deploy `apps/api` to stateless short-timeout serverless functions.
