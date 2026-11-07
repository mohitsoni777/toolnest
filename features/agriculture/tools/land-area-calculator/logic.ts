/** Plot geometry for farm land. All functions work in whatever length unit the caller uses. */

export interface Point {
  x: number;
  y: number;
}

export interface ShapeArea {
  /** Area in square length units. */
  area: number;
  /** Perimeter in length units, or null when the inputs do not determine it. */
  perimeter: number | null;
}

export function rectangle(length: number, width: number): ShapeArea {
  return { area: length * width, perimeter: 2 * (length + width) };
}

export function square(side: number): ShapeArea {
  return { area: side * side, perimeter: 4 * side };
}

export function triangleBaseHeight(base: number, height: number): ShapeArea {
  return { area: (base * height) / 2, perimeter: null };
}

/** Heron's formula. Throws a readable error when the sides cannot close into a triangle. */
export function triangleSides(a: number, b: number, c: number): ShapeArea {
  const [x, y, z] = [a, b, c].sort((p, q) => p - q);
  if (x + y <= z) {
    throw new Error("These three sides cannot form a triangle: the longest side must be shorter than the other two added together.");
  }
  const s = (a + b + c) / 2;
  return { area: Math.sqrt(s * (s - a) * (s - b) * (s - c)), perimeter: a + b + c };
}

/** Trapezoid with two parallel sides and the perpendicular distance between them. */
export function trapezoid(a: number, b: number, height: number): ShapeArea {
  return { area: ((a + b) / 2) * height, perimeter: null };
}

export function circle(radius: number): ShapeArea {
  return { area: Math.PI * radius * radius, perimeter: 2 * Math.PI * radius };
}

/**
 * Four-sided plot measured with one diagonal: sides AB, BC, CD, DA and the diagonal AC split it
 * into two triangles whose areas add up.
 */
export function quadrilateral(ab: number, bc: number, cd: number, da: number, ac: number): ShapeArea {
  let t1: ShapeArea;
  let t2: ShapeArea;
  try {
    t1 = triangleSides(ab, bc, ac);
  } catch {
    throw new Error("The diagonal does not fit with sides AB and BC: it must be shorter than AB + BC and longer than their difference.");
  }
  try {
    t2 = triangleSides(cd, da, ac);
  } catch {
    throw new Error("The diagonal does not fit with sides CD and DA: it must be shorter than CD + DA and longer than their difference.");
  }
  return { area: t1.area + t2.area, perimeter: ab + bc + cd + da };
}

/** Shoelace formula for a straight-edged outline. The first corner may be repeated at the end. */
export function polygon(points: Point[]): ShapeArea {
  const pts = dropClosingPoint(points);
  let twice = 0;
  let per = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % pts.length];
    twice += p.x * q.y - q.x * p.y;
    per += Math.hypot(q.x - p.x, q.y - p.y);
  }
  return { area: Math.abs(twice) / 2, perimeter: per };
}

function dropClosingPoint(points: Point[]): Point[] {
  if (points.length > 3) {
    const first = points[0];
    const last = points[points.length - 1];
    if (first.x === last.x && first.y === last.y) return points.slice(0, -1);
  }
  return points;
}

/** Reads "x, y" pairs, one per line. Separators can be commas, spaces, tabs or semicolons. */
export function parsePoints(text: string): { points: Point[]; error?: string } {
  const points: Point[] = [];
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const parts = line.split(/[\s,;]+/).filter(Boolean);
    if (parts.length !== 2) return { points, error: `Line ${i + 1} should have exactly two numbers (x and y), for example 120, 45.` };
    const x = Number(parts[0]);
    const y = Number(parts[1]);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return { points, error: `Line ${i + 1} contains something that is not a number.` };
    points.push({ x, y });
  }
  const pts = dropClosingPoint(points);
  if (pts.length < 3) return { points: pts, error: "Enter at least three corners, one per line." };
  return { points: pts };
}

function segmentsCross(p1: Point, p2: Point, p3: Point, p4: Point): boolean {
  const d = (a: Point, b: Point, c: Point) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  const d1 = d(p3, p4, p1);
  const d2 = d(p3, p4, p2);
  const d3 = d(p1, p2, p3);
  const d4 = d(p1, p2, p4);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}

/** True when two non-neighbouring edges of the outline cross each other. */
export function polygonSelfIntersects(points: Point[]): boolean {
  const pts = dropClosingPoint(points);
  const n = pts.length;
  if (n < 4) return false;
  for (let i = 0; i < n; i++) {
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      if (segmentsCross(pts[i], pts[(i + 1) % n], pts[j], pts[(j + 1) % n])) return true;
    }
  }
  return false;
}
