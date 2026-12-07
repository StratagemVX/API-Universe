# Deterministic Visualization Engine

Location: `apps/web/src/components/VisualizationEngine.tsx` & `packages/curriculum/src/levels/builder.ts`.

- **Single Authoritative State:** `activeIndex`, `simMethod`, and `replayPulse` derive nodes, active edges, payload annotations, metrics strip, `WHAT CHANGED` diff, and right-hand step explanation deterministically.
- **Progressive Disclosure:** Only components introduced up to `activeIndex` appear on the warm-paper grid.
- **Playback Controls:** `Next`, `Back`, `Play All`, `Pause`, `Replay Step`, `Restart`, `Speed (0.5x/1x/2x)`, `Zoom`, `Fullscreen`, `Reduced Motion`, and keyboard shortcuts (`←`, `→`, `R`, `Space`) guarded against input elements.
- **2D ↔ 3D Sync:** Persists `{ moduleSlug, title, stepIndex, method, diagramType }` to `sessionStorage`.
