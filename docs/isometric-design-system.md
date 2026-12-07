# Isometric 2.5D Visualization Architecture & Documentation

## 1. Isometric Coordinate & Projection System (`apps/web/src/components/isometric/projection.ts`)
- `screenX = (worldX - worldY) * cos(30°) * 56`
- `screenY = ((worldX + worldY) * sin(30°) - worldZ) * 56`
- Painter's depth ordering (`wx + wy`), responsive `computeSceneViewBox()`, and ground diamond footprints (`isoGroundDiamond`).

## 2. Original Isometric SVG Illustration Library (`apps/web/src/components/isometric/IsometricIcons.tsx`)
Handcrafted multi-face vector silhouettes using the Designed-to-Scale warm paper palette (`#F7EFE4` canvas, `#1D1B18` outlines, `#CFE3B2`/`#F6E6C9`/`#E7DDF5`/`#EBE3F1`/`#DFF0DE` semantic faces):
- `laptop`, `dns`, `router`, `server`, `gateway`, `auth`, `database`, `cache`, `queue`, `middleware`, `mobile`.

## 3. Connection Routing & Path Marker Animation (`apps/web/src/components/isometric/IsometricScene.tsx`)
- Curved isometric SVG paths (`buildIsoConnectionPath`) with active (`#2F8A43`), completed (`#5F584F`), and pending dashed (`#B6AC9F`) styles.
- Transfer markers (`request`, `response`, `handshake`, `error`) animate along the actual `<path>` geometry via `SVGPathElement.getPointAtLength()`.

## 4. Semantic Zoom (`IsometricScene.tsx`)
- Clicking `Web Server` reveals internal `Listener -> Router & Middleware -> Controller & Service -> Repository`.
- Clicking `Database` reveals `Connection Pool -> B-Tree Index Scan -> ACID Commit`.
- `← Back to Architecture` restores parent context cleanly.
