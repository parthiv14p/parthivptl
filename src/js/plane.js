import { BackSide, BufferAttribute, BufferGeometry, FrontSide, Group, Mesh, MeshStandardMaterial } from 'three';

/**
 * A sheet of paper that really folds into a paper plane.
 * The flat sheet is cut along every crease it will ever get; each piece remembers
 * which folds it takes part in, so any moment of the folding can be computed.
 * The nose is the middle of the top edge (+y), the text side faces +z.
 */
const T2 = Math.tan(Math.PI / 8);

// Splits a piece along the line a*x + b*y = c, measured in the folded state
function split(piece, a, b, c) {
  const val = piece.fold.map(([x, y]) => a * x + b * y - c);
  const parts = [{ flat: [], fold: [] }, { flat: [], fold: [] }];
  const n = val.length;
  const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  for (let i = 0; i < n; i += 1) {
    const j = (i + 1) % n;
    const side = val[i] >= 0 ? 1 : 0;
    parts[side].flat.push(piece.flat[i]);
    parts[side].fold.push(piece.fold[i]);
    if (val[i] >= 0 !== val[j] >= 0) {
      const t = val[i] / (val[i] - val[j]);
      const f = mix(piece.flat[i], piece.flat[j], t);
      const g = mix(piece.fold[i], piece.fold[j], t);
      parts.forEach((p) => {
        p.flat.push(f);
        p.fold.push(g);
      });
    }
  }
  return parts.map((p) => (p.flat.length > 2 ? { ...piece, ...p } : null));
}

// Mirrors a point on the line through (0, top) with direction (dx, dy)
function reflect([x, y], top, dx, dy) {
  const px = x;
  const py = y - top;
  const d = 2 * (px * dx + py * dy);
  return [d * dx - px, d * dy - py + top];
}

export function createPlane(w, h, texture = null) {
  const top = h / 2;
  const s8 = Math.sin(Math.PI / 8);
  const c8 = Math.cos(Math.PI / 8);
  const r2 = Math.SQRT1_2;
  const keel = Math.min(w, h) * 0.105;
  let pieces = [];
  [1, -1].forEach((side) => {
    const rect = [[0, top], [(side * w) / 2, top], [(side * w) / 2, -top], [0, -top]];
    let list = [{ side, flat: rect, fold: rect, m1: false, m2: false, wing: false }];
    // 1: the corner comes down to the middle
    list = list.flatMap((p) => {
      const [stay, go] = split(p, side, 1, top);
      if (go) {
        go.m1 = true;
        go.fold = go.fold.map((q) => reflect(q, top, side * r2, -r2));
      }
      return [stay, go];
    }).filter(Boolean);
    // 2: and once more, sharper
    list = list.flatMap((p) => {
      const [stay, go] = split(p, side, T2, T2 * top);
      if (go) {
        go.m2 = true;
        go.fold = go.fold.map((q) => reflect(q, top, side * s8, -c8));
      }
      return [stay, go];
    }).filter(Boolean);
    // 3: the wings bend away from the keel
    list = list.flatMap((p) => {
      const [inner, outer] = split(p, side, 0, keel);
      if (outer) outer.wing = true;
      return [inner, outer];
    }).filter(Boolean);
    pieces = pieces.concat(list);
  });

  // Triangles
  const verts = [];
  pieces.forEach((p) => {
    for (let i = 1; i < p.flat.length - 1; i += 1) {
      let tri = [p.flat[0], p.flat[i], p.flat[i + 1]];
      const area = (tri[1][0] - tri[0][0]) * (tri[2][1] - tri[0][1]) - (tri[2][0] - tri[0][0]) * (tri[1][1] - tri[0][1]);
      if (area < 0) tri = [tri[0], tri[2], tri[1]];
      tri.forEach(([x, y]) => verts.push({ x, y, p }));
    }
  });
  const pos = new Float32Array(verts.length * 3);
  const uv = new Float32Array(verts.length * 2);
  verts.forEach((v, i) => {
    uv[i * 2] = v.x / w + 0.5;
    uv[i * 2 + 1] = v.y / h + 0.5;
  });
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(pos, 3));
  geo.setAttribute('uv', new BufferAttribute(uv, 2));

  const paper = { color: '#fffdf6', roughness: 0.9, envMapIntensity: 0.5, flatShading: true, emissive: '#fffdf6', emissiveIntensity: 0.38 };
  const front = new Mesh(geo, new MeshStandardMaterial({ ...paper, side: FrontSide, map: texture, emissiveMap: texture, emissiveIntensity: 0.42 }));
  const back = new Mesh(geo, new MeshStandardMaterial({ ...paper, color: '#f1e9d2', emissiveIntensity: 0.3, side: BackSide }));
  const group = new Group();
  front.frustumCulled = false;
  back.frustumCulled = false;
  group.add(front, back);

  const e = Math.min(w, h) * 0.0035;
  // Turns [x, y, z] round the line through (0, top) with direction (dx, dy)
  const turn = (q, dx, dy, a) => {
    const c = Math.cos(a);
    const s = Math.sin(a);
    const [x, y, z] = [q[0], q[1] - top, q[2]];
    const d = (x * dx + y * dy) * (1 - c);
    return [x * c + dy * z * s + dx * d, y * c - dx * z * s + dy * d + top, z * c + (dx * y - dy * x) * s];
  };

  /** a, b: the two corner folds; c: keel and wings. All 0..1. */
  const setFold = (a, b, c) => {
    const body = c * 1.42;
    verts.forEach((v, i) => {
      const { side, m1, m2, wing } = v.p;
      let q = [v.x, v.y, 0];
      if (m1) {
        q = turn(q, side * r2, -r2, side * a * Math.PI);
        q[2] += e * a;
      }
      if (m2) {
        q = turn(q, side * s8, -c8, side * b * Math.PI);
        q[2] += e * 2 * b;
      }
      // Wings turn back up as much as the keel goes down, plus a little lift
      if (wing) {
        const x = Math.abs(q[0]) - keel;
        const k = c * 1.6;
        const nx = x * Math.cos(k) - q[2] * Math.sin(k);
        q[2] = x * Math.sin(k) + q[2] * Math.cos(k);
        q[0] = side * (keel + nx);
      }
      const x = Math.abs(q[0]);
      const nx = x * Math.cos(body) + q[2] * Math.sin(body);
      q[2] = -x * Math.sin(body) + q[2] * Math.cos(body);
      q[0] = side * nx;
      pos.set(q, i * 3);
    });
    geo.attributes.position.needsUpdate = true;
  };
  setFold(0, 0, 0);
  return { group, setFold };
}
