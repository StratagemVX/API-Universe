export interface WorldPoint {
  x: number;
  y: number;
  z?: number;
}

export interface ScreenPoint {
  x: number;
  y: number;
}

const COS30 = Math.cos(Math.PI / 6); // ~0.866025
const SIN30 = Math.sin(Math.PI / 6); // 0.5
const UNIT_SCALE = 56;

/**
 * Deterministic 2.5D isometric projection:
 * screenX = (worldX - worldY) * cos(30°)
 * screenY = (worldX + worldY) * sin(30°) - worldZ
 */
export function isoProject(wx: number, wy: number, wz: number = 0): ScreenPoint {
  return {
    x: Number(((wx - wy) * COS30 * UNIT_SCALE).toFixed(2)),
    y: Number((((wx + wy) * SIN30 - wz) * UNIT_SCALE).toFixed(2)),
  };
}

/**
 * Generates an isometric ground diamond polygon around (wx, wy) with half-extents (rx, ry).
 */
export function isoGroundDiamond(wx: number, wy: number, rx: number = 0.95, ry: number = 0.95): string {
  const p1 = isoProject(wx - rx, wy - ry, 0);
  const p2 = isoProject(wx + rx, wy - ry, 0);
  const p3 = isoProject(wx + rx, wy + ry, 0);
  const p4 = isoProject(wx - rx, wy + ry, 0);
  return `${p1.x},${p1.y} ${p2.x},${p2.y} ${p3.x},${p3.y} ${p4.x},${p4.y}`;
}

/**
 * Generates an isometric box's 3 visible faces (top, left, right) in SVG polygon points.
 */
export function isoBoxFaces(wx: number, wy: number, wz: number, sx: number, sy: number, sz: number) {
  const hx = sx / 2;
  const hy = sy / 2;
  const t1 = isoProject(wx - hx, wy - hy, wz + sz);
  const t2 = isoProject(wx + hx, wy - hy, wz + sz);
  const t3 = isoProject(wx + hx, wy + hy, wz + sz);
  const t4 = isoProject(wx - hx, wy + hy, wz + sz);

  const b2 = isoProject(wx + hx, wy - hy, wz);
  const b3 = isoProject(wx + hx, wy + hy, wz);
  const b4 = isoProject(wx - hx, wy + hy, wz);

  return {
    top: `${t1.x},${t1.y} ${t2.x},${t2.y} ${t3.x},${t3.y} ${t4.x},${t4.y}`,
    left: `${t4.x},${t4.y} ${t3.x},${t3.y} ${b3.x},${b3.y} ${b4.x},${b4.y}`,
    right: `${t3.x},${t3.y} ${t2.x},${t2.y} ${b2.x},${b2.y} ${b3.x},${b3.y}`,
    topCenter: isoProject(wx, wy, wz + sz),
    baseCenter: isoProject(wx, wy, wz),
  };
}

/**
 * Builds a smooth isometric SVG path between two world positions with optional lane offset,
 * or a softly rounded foreground elbow when elbowWorld is provided.
 */
export function buildIsoConnectionPath(
  from: WorldPoint,
  to: WorldPoint,
  laneOffset: number = 0,
  elbowWorld?: WorldPoint
): { d: string; mid: ScreenPoint; start: ScreenPoint; end: ScreenPoint } {
  const a = isoProject(from.x, from.y + laneOffset * 0.14, from.z ?? 0.18);
  const b = isoProject(to.x, to.y + laneOffset * 0.14, to.z ?? 0.18);

  if (elbowWorld) {
    const e = isoProject(elbowWorld.x, elbowWorld.y + laneOffset * 0.14, elbowWorld.z ?? 0.08);
    // Softly rounded corner around elbow e
    const v1x = a.x - e.x;
    const v1y = a.y - e.y;
    const v2x = b.x - e.x;
    const v2y = b.y - e.y;
    const len1 = Math.hypot(v1x, v1y) || 1;
    const len2 = Math.hypot(v2x, v2y) || 1;
    const r = Math.min(26, len1 * 0.35, len2 * 0.35);
    const p1x = (e.x + (v1x / len1) * r).toFixed(2);
    const p1y = (e.y + (v1y / len1) * r).toFixed(2);
    const p2x = (e.x + (v2x / len2) * r).toFixed(2);
    const p2y = (e.y + (v2y / len2) * r).toFixed(2);
    return {
      d: `M ${a.x} ${a.y} L ${p1x} ${p1y} Q ${e.x} ${e.y} ${p2x} ${p2y} L ${b.x} ${b.y}`,
      mid: { x: e.x, y: e.y - 6 },
      start: a,
      end: b,
    };
  }

  const mx = Number(((a.x + b.x) / 2).toFixed(2));
  const my = Number(((a.y + b.y) / 2 - Math.abs(laneOffset) * 8).toFixed(2));
  return {
    d: `M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}`,
    mid: { x: mx, y: my },
    start: a,
    end: b,
  };
}

/**
 * Computes responsive SVG viewBox covering all visible world points with balanced framing.
 */
export function computeSceneViewBox(points: WorldPoint[]): string {
  if (points.length === 0) return '-280 -190 560 380';
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const pt of points) {
    const s = isoProject(pt.x, pt.y, pt.z ?? 0);
    minX = Math.min(minX, s.x - 115);
    maxX = Math.max(maxX, s.x + 115);
    minY = Math.min(minY, s.y - 108);
    maxY = Math.max(maxY, s.y + 98);
  }

  const width = Math.max(460, maxX - minX);
  const height = Math.max(300, maxY - minY);
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  return `${(cx - width / 2).toFixed(1)} ${(cy - height / 2).toFixed(1)} ${width.toFixed(1)} ${height.toFixed(1)}`;
}
