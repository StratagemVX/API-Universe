# Camera Navigation System

Each of the 7 inspectable components in `ThreeApiWorld.tsx` defines:
- Stable `id`, `layer`, `parentId`, `pos`, and `cameraOffset`.
- Bounded Free Exploration spherical coordinates (`phi` clamped `[0.08, 1.35]`, `radius` clamped `[3.5, 18]`), plus explicit `Reset Camera`.
- Guided mode smoothly interpolates `camera.position` and `lookTarget` via `Vector3.lerp` without clipping (`near = 0.2`, `far = 80`) or Z-fighting.
- Parent hierarchy navigation (`↑ Parent: <parentId>`) restores parent context cleanly.
