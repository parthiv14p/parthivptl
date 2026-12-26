/**
 * The outline of the sunglasses. Shared by the 3D model, the lens windows in
 * "How I see it" and nothing heavier: this file has no dependencies.
 * One unit is half the width of the front; y points up.
 */
// Right half of the frame, from the top of the bridge round to the nose
export const HALF = [[0, 0.231], [0.06, 0.232], [0.14, 0.24], [0.28, 0.286], [0.5, 0.33], [0.76, 0.342], [0.96, 0.326], [1.014, 0.288], [1.004, 0.2], [0.966, 0.11], [0.954, -0.04], [0.918, -0.21], [0.83, -0.348], [0.68, -0.416], [0.5, -0.42], [0.35, -0.366], [0.244, -0.246], [0.18, -0.1], [0.13, 0.024], [0.07, 0.072], [0, 0.083]];
export const LENS = [[0.176, 0.13], [0.232, 0.206], [0.37, 0.252], [0.56, 0.27], [0.75, 0.264], [0.868, 0.22], [0.898, 0.1], [0.88, -0.07], [0.83, -0.225], [0.71, -0.318], [0.56, -0.344], [0.42, -0.325], [0.316, -0.243], [0.23, -0.105], [0.186, 0.03]];

/** Both lens openings as one SVG path, scaled to px, with (0, 0) at (cx, cy). */
export function lensPath(size, cx, cy, shrink = 1) {
  const one = (side) => {
    const pts = LENS.map(([x, y]) => [cx + side * (0.545 + (x - 0.545) * shrink) * size, cy - (-0.036 + (y + 0.036) * shrink) * size]);
    const n = pts.length;
    let d = `M${pts[0].map((v) => v.toFixed(1)).join(' ')}`;
    for (let i = 0; i < n; i += 1) {
      const [p0, p1, p2, p3] = [pts[(i - 1 + n) % n], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]];
      const c = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]];
      d += `C${c.map((v) => v.toFixed(1)).join(' ')}`;
    }
    return `${d}Z`;
  };
  return one(-1) + one(1);
}
