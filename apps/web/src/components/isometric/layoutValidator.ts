import { isoProject } from './projection';

export interface LayoutNodeInput {
  id: string;
  wx: number;
  wy: number;
  label: string;
}

export interface BoundingBox {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface LayoutValidationResult {
  valid: boolean;
  nodeCollisions: Array<[string, string]>;
  labelCollisions: Array<[string, string]>;
  minClearancePx: number;
}

function boxesOverlap(a: BoundingBox, b: BoundingBox, padding: number = 0): boolean {
  return !(
    a.x2 + padding <= b.x1 ||
    b.x2 + padding <= a.x1 ||
    a.y2 + padding <= b.y1 ||
    b.y2 + padding <= a.y1
  );
}

/**
 * Geometry-aware layout validator checking projected node & label bounding boxes.
 */
export function validateIsoLayout(nodes: LayoutNodeInput[], minClearancePx: number = 24): LayoutValidationResult {
  const nodeBoxes: BoundingBox[] = nodes.map((n) => {
    const s = isoProject(n.wx, n.wy, 0);
    return { id: n.id, x1: s.x - 45, y1: s.y - 50, x2: s.x + 45, y2: s.y + 25 };
  });

  const labelBoxes: BoundingBox[] = nodes.map((n) => {
    const b = isoProject(n.wx, n.wy, -0.55);
    return { id: n.id, x1: b.x - 62, y1: b.y, x2: b.x + 62, y2: b.y + 28 };
  });

  const nodeCollisions: Array<[string, string]> = [];
  const labelCollisions: Array<[string, string]> = [];
  let minObserved = Infinity;

  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      if (boxesOverlap(nodeBoxes[i], nodeBoxes[j], minClearancePx)) {
        nodeCollisions.push([nodes[i].id, nodes[j].id]);
      }
      if (boxesOverlap(labelBoxes[i], labelBoxes[j], 12)) {
        labelCollisions.push([nodes[i].id, nodes[j].id]);
      }
      const dx = Math.max(0, Math.max(nodeBoxes[i].x1 - nodeBoxes[j].x2, nodeBoxes[j].x1 - nodeBoxes[i].x2));
      const dy = Math.max(0, Math.max(nodeBoxes[i].y1 - nodeBoxes[j].y2, nodeBoxes[j].y1 - nodeBoxes[i].y2));
      minObserved = Math.min(minObserved, Math.hypot(dx, dy));
    }
  }

  return {
    valid: nodeCollisions.length === 0 && labelCollisions.length === 0,
    nodeCollisions,
    labelCollisions,
    minClearancePx: nodes.length < 2 ? minClearancePx : Number(minObserved.toFixed(1)),
  };
}
