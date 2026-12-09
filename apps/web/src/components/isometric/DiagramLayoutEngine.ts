import { isoProject, type ScreenPoint, type WorldPoint } from './projection';
import type { IsometricNodeKind } from './IsometricIcons';

export interface LayoutBox {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface NodeLike {
  id: string;
  kind: IsometricNodeKind;
  wx: number;
  wy: number;
  label: string;
  sublabel?: string;
  topPill?: string;
  personPill?: string;
  labelPlacement?: 'bottom' | 'top' | 'right';
  utilizationPct?: number;
  processing?: boolean;
}

export function boxesIntersect(a: LayoutBox, b: LayoutBox, padding = 0): boolean {
  return !(
    a.x2 + padding <= b.x1 ||
    b.x2 + padding <= a.x1 ||
    a.y2 + padding <= b.y1 ||
    b.y2 + padding <= a.y1
  );
}

/**
 * Computes the complete screen-space bounding box for an isometric node,
 * including its 2.5D illustration, shadows, ports, topPill, and bottom/side labels.
 */
export function computeNodeScreenBounds(node: NodeLike): LayoutBox {
  const s = isoProject(node.wx, node.wy, 0);
  const bottomAnchorY = s.y + 29.1; // isoProject(0, 0, -0.52).y
  const topAnchorY = s.y - 82.9; // isoProject(0, 0, 1.48).y

  // Base illustration bounds (including active selection diamond: 1.08 * 56 = 60.5)
  let x1 = s.x - 105;
  let x2 = s.x + 105;
  let y1 = s.y - 84;
  let y2 = s.y + 62;

  if (node.kind === 'laptop') {
    x1 = s.x - 105;
    x2 = s.x + 105;
    y1 = s.y - 86;
    y2 = s.y + 62;
  } else if (node.kind === 'users') {
    x1 = s.x - 105;
    x2 = s.x + 105;
    y1 = s.y - 62;
    y2 = s.y + 62;
  } else if (node.kind === 'database') {
    x1 = s.x - 105;
    x2 = s.x + 105;
    y1 = s.y - 62;
    y2 = s.y + 62;
  }

  // Top pill / utilization / processing badges
  if (node.topPill) {
    const pw = Math.max(128, node.topPill.length * 7.6 + 32);
    x1 = Math.min(x1, s.x - pw / 2);
    x2 = Math.max(x2, s.x + pw / 2);
    y1 = Math.min(y1, topAnchorY - 28);
  }
  if (node.processing) {
    x1 = Math.min(x1, s.x - 42);
    x2 = Math.max(x2, s.x + 42);
    y1 = Math.min(y1, topAnchorY - 36);
  }
  if (typeof node.utilizationPct === 'number') {
    x1 = Math.min(x1, s.x - 36);
    x2 = Math.max(x2, s.x + 66);
    y1 = Math.min(y1, topAnchorY - 26);
  }

  // Labels
  if (node.kind === 'database' && node.labelPlacement !== 'top') {
    const dbLabelW = Math.max(82, node.label.length * 7.8 + 18);
    x2 = Math.max(x2, s.x + 44 + dbLabelW);
    y1 = Math.min(y1, s.y - 26);
    if (node.sublabel) {
      const subW = Math.max(140, node.sublabel.length * 7.6 + 28);
      x1 = Math.min(x1, s.x - subW / 2);
      x2 = Math.max(x2, s.x + subW / 2);
      y2 = Math.max(y2, bottomAnchorY + 32);
    }
  } else if (node.personPill) {
    const pw = Math.max(64, node.personPill.length * 8.4 + 28);
    x1 = Math.min(x1, s.x - pw / 2);
    x2 = Math.max(x2, s.x + pw / 2);
    y2 = Math.max(y2, bottomAnchorY + 28);
  } else {
    const lw = Math.max(128, Math.max(node.label.length, (node.sublabel ?? '').length) * 7.8 + 28);
    const lh = node.sublabel ? 36 : 24;
    if (node.labelPlacement === 'top') {
      const topY = topAnchorY - (node.sublabel ? 44 : 32);
      x1 = Math.min(x1, s.x - lw / 2);
      x2 = Math.max(x2, s.x + lw / 2);
      y1 = Math.min(y1, topY);
    } else if (node.labelPlacement === 'right') {
      x2 = Math.max(x2, s.x + 46 + lw);
      y1 = Math.min(y1, s.y - 12);
      y2 = Math.max(y2, s.y - 12 + lh);
    } else {
      x1 = Math.min(x1, s.x - lw / 2);
      x2 = Math.max(x2, s.x + lw / 2);
      y2 = Math.max(y2, bottomAnchorY + 4 + lh);
    }
  }

  return { x1, y1, x2, y2 };
}

/**
 * Generates clean, well-spaced isometric world coordinates for N actors
 * in a balanced staggered horizontal-zigzag pattern, then iteratively resolves
 * any remaining bounding-box collisions caused by wide labels.
 */
export function resolveStaggeredLayout<T extends NodeLike>(
  nodes: T[],
  minClearancePx = 30
): T[] {
  if (nodes.length <= 1) return nodes;

  // Initial staggered placement: alternate top/bottom rows with wide horizontal spread
  // In isometric projection: screenX = (wx - wy) * 48.5, screenY = (wx + wy) * 28
  // Setting U = wx - wy (horizontal) and V = wx + wy (vertical):
  // wx = (U + V) / 2, wy = (V - U) / 2
  const placed: T[] = nodes.map((n, idx) => {
    const count = nodes.length;
    const uSpan = count <= 2 ? 5.2 : count === 3 ? 7.6 : count === 4 ? 9.8 : 11.8;
    const u = count === 1 ? 0 : -uSpan / 2 + (idx / (count - 1)) * uSpan;
    const v = count <= 2 ? 0 : idx % 2 === 0 ? -2.7 : 2.7;
    return {
      ...n,
      wx: Number(((u + v) / 2).toFixed(2)),
      wy: Number(((v - u) / 2).toFixed(2)),
    };
  });

  return resolveExistingCollisions(placed, minClearancePx);
}

/**
 * Iteratively pushes apart any colliding nodes in an existing layout
 * while preserving their relative horizontal/vertical ordering.
 */
export function resolveExistingCollisions<T extends NodeLike>(
  nodes: T[],
  minClearancePx = 28
): T[] {
  if (nodes.length <= 1) return nodes;
  const result = nodes.map((n) => ({ ...n }));

  for (let iter = 0; iter < 60; iter++) {
    let moved = false;
    for (let i = 0; i < result.length; i++) {
      for (let j = i + 1; j < result.length; j++) {
        const a = computeNodeScreenBounds(result[i]);
        const b = computeNodeScreenBounds(result[j]);
        if (!boxesIntersect(a, b, minClearancePx)) continue;

        moved = true;
        const aCx = (a.x1 + a.x2) / 2;
        const bCx = (b.x1 + b.x2) / 2;
        const aCy = (a.y1 + a.y2) / 2;
        const bCy = (b.y1 + b.y2) / 2;

        const overlapX = Math.min(a.x2 + minClearancePx - b.x1, b.x2 + minClearancePx - a.x1);
        const overlapY = Math.min(a.y2 + minClearancePx - b.y1, b.y2 + minClearancePx - a.y1);

        // Push along the axis requiring less displacement (prefer horizontal spread)
        if (overlapX <= overlapY * 1.35) {
          const dir = aCx <= bCx ? 1 : -1;
          const deltaU = Math.max(0.35, (overlapX / 2 + 4) / 48.5);
          // Decreasing U on left node, increasing U on right node
          result[i].wx -= (dir * deltaU) / 2;
          result[i].wy += (dir * deltaU) / 2;
          result[j].wx += (dir * deltaU) / 2;
          result[j].wy -= (dir * deltaU) / 2;
        } else {
          const dir = aCy <= bCy ? 1 : -1;
          const deltaV = Math.max(0.35, (overlapY / 2 + 4) / 28);
          result[i].wx -= (dir * deltaV) / 2;
          result[i].wy -= (dir * deltaV) / 2;
          result[j].wx += (dir * deltaV) / 2;
          result[j].wy += (dir * deltaV) / 2;
        }
      }
    }
    if (!moved) break;
  }

  return result.map((n) => ({
    ...n,
    wx: Number(n.wx.toFixed(2)),
    wy: Number(n.wy.toFixed(2)),
  }));
}

export interface PlacedCaption {
  edgeId: string;
  x: number;
  y: number;
  width: number;
  height: number;
  midX: number;
  midY: number;
  needsLeader: boolean;
}

/**
 * Collision-aware edge caption / animation annotation placer.
 * Tests candidate positions around the edge midpoint and selects the first
 * position that does not intersect any node bounds or already-placed captions.
 */
export function resolveEdgeCaptionPositions(
  captions: Array<{ edgeId: string; mid: ScreenPoint; text: string }>,
  nodeBounds: LayoutBox[],
  clearance = 10
): Map<string, PlacedCaption> {
  const placedMap = new Map<string, PlacedCaption>();
  const occupied: LayoutBox[] = [...nodeBounds];

  for (const cap of captions) {
    const w = Math.max(108, cap.text.length * 7 + 24);
    const h = 21;

    // Candidate offsets relative to edge midpoint (try close first, then clear lanes)
    const candidates: Array<[number, number]> = [
      [0, 14],
      [0, -34],
      [0, 42],
      [0, -60],
      [-70, 14],
      [70, 14],
      [-70, -34],
      [70, -34],
      [0, 74],
      [0, -90],
      [-115, 42],
      [115, 42],
      [0, 108],
      [0, -120],
    ];

    let chosenX = cap.mid.x;
    let chosenY = cap.mid.y + 14;
    let found = false;

    for (const [dx, dy] of candidates) {
      const cx = cap.mid.x + dx;
      const cy = cap.mid.y + dy;
      const box: LayoutBox = {
        x1: cx - w / 2,
        y1: cy,
        x2: cx + w / 2,
        y2: cy + h,
      };
      const hits = occupied.some((occ) => boxesIntersect(box, occ, clearance));
      if (!hits) {
        chosenX = cx;
        chosenY = cy;
        occupied.push(box);
        found = true;
        break;
      }
    }

    if (!found) {
      // Fallback: place cleanly below the lowest obstacle at mid.x
      const maxBottom = occupied.reduce((m, b) => Math.max(m, b.y2), cap.mid.y);
      chosenX = cap.mid.x;
      chosenY = maxBottom + clearance + 4;
      occupied.push({
        x1: chosenX - w / 2,
        y1: chosenY,
        x2: chosenX + w / 2,
        y2: chosenY + h,
      });
    }

    const dist = Math.hypot(chosenX - cap.mid.x, chosenY - cap.mid.y);
    placedMap.set(cap.edgeId, {
      edgeId: cap.edgeId,
      x: Number(chosenX.toFixed(1)),
      y: Number(chosenY.toFixed(1)),
      width: w,
      height: h,
      midX: cap.mid.x,
      midY: cap.mid.y,
      needsLeader: dist > 20,
    });
  }

  return placedMap;
}

/**
 * Computes a tight, zero-clipping SVG viewBox from all node bounds,
 * edge points, and placed caption bounds.
 */
export function computeBoundsViewBox(
  nodeBounds: LayoutBox[],
  extraPoints: WorldPoint[],
  captions: PlacedCaption[],
  padding = 28
): string {
  if (nodeBounds.length === 0 && extraPoints.length === 0) {
    return '-280 -190 560 380';
  }
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const b of nodeBounds) {
    minX = Math.min(minX, b.x1);
    maxX = Math.max(maxX, b.x2);
    minY = Math.min(minY, b.y1);
    maxY = Math.max(maxY, b.y2);
  }

  for (const pt of extraPoints) {
    const s = isoProject(pt.x, pt.y, pt.z ?? 0);
    minX = Math.min(minX, s.x - 40);
    maxX = Math.max(maxX, s.x + 40);
    minY = Math.min(minY, s.y - 40);
    maxY = Math.max(maxY, s.y + 40);
  }

  for (const c of captions) {
    minX = Math.min(minX, c.x - c.width / 2);
    maxX = Math.max(maxX, c.x + c.width / 2);
    minY = Math.min(minY, c.y);
    maxY = Math.max(maxY, c.y + c.height);
  }

  minX -= padding;
  maxX += padding;
  minY -= padding;
  maxY += padding;

  const width = Math.max(460, maxX - minX);
  const height = Math.max(300, maxY - minY);
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  return `${(cx - width / 2).toFixed(1)} ${(cy - height / 2).toFixed(1)} ${width.toFixed(1)} ${height.toFixed(1)}`;
}
