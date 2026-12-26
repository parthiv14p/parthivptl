import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CapsuleGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Shape,
  SplineCurve,
  SRGBColorSpace,
  Vector2,
} from 'three';
import { HALF, LENS } from './glasses-shape.js';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * The sunglasses, modelled in code. No model file to download.
 * One unit is half the width of the front, so the frame runs from x = -1 to 1.
 * +z faces the viewer; the arms run back along -z and fold at the hinges.
 */

const V = (points) => points.map(([x, y]) => new Vector2(x, y));


const curveZ = (x) => -0.115 * x * x; // the front wraps round the face
const mirror = (points) => points.map(([x, y]) => [-x, y]).reverse();

function frontGeometry() {
  const right = new SplineCurve(V(HALF)).getPoints(130);
  const left = right.slice(1, -1).map((p) => new Vector2(-p.x, p.y)).reverse();
  const shape = new Shape([...right, ...left]);
  [LENS, mirror(LENS)].forEach((outline) => {
    shape.holes.push(new Shape(new SplineCurve(V([...outline, outline[0]])).getPoints(110)));
  });
  let geo = new ExtrudeGeometry(shape, { depth: 0.075, bevelEnabled: true, bevelThickness: 0.026, bevelSize: 0.02, bevelOffset: -0.02, bevelSegments: 5, curveSegments: 1 });
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i += 1) {
    const x = p.getX(i);
    // Thicker along the brow, like a cut piece of acetate
    const brow = Math.max(0, p.getY(i) - 0.05) * 0.1;
    p.setZ(i, p.getZ(i) * (1 + brow) - 0.0375 + curveZ(x));
  }
  geo = toCreasedNormals(geo, 0.7);
  return geo;
}

// A slightly domed disc filling the lens outline, with uv for the text inside it
function lensGeometry(side, lift = 0, grow = 1.02) {
  const outline = side > 0 ? LENS : mirror(LENS);
  const edge = new SplineCurve(V([...outline, outline[0]])).getPoints(96);
  const c = { x: side * 0.535, y: -0.036 };
  const RINGS = 14;
  const N = edge.length - 1;
  const pos = [];
  const uv = [];
  const index = [];
  for (let r = 0; r <= RINGS; r += 1) {
    const k = (r / RINGS) * grow;
    for (let i = 0; i <= N; i += 1) {
      const x = c.x + (edge[i].x - c.x) * k;
      const y = c.y + (edge[i].y - c.y) * k;
      pos.push(x, y, curveZ(x) + 0.05 * (1 - (r / RINGS) ** 2) - 0.012 + lift);
      uv.push((x - c.x) / 0.78 + 0.5, (y - c.y) / 0.64 + 0.5);
      if (r < RINGS && i < N) {
        const a = r * (N + 1) + i;
        const b = a + N + 1;
        // Outline runs clockwise on both sides
        index.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

function armGeometry() {
  // Side view: length along x (later turned to run backwards), height along y
  const top = [[0, 0.075], [0.4, 0.07], [0.95, 0.058], [1.3, 0.05], [1.52, 0.012], [1.72, -0.1], [1.84, -0.2], [1.862, -0.24]];
  const bottom = [[1.85, -0.262], [1.81, -0.262], [1.66, -0.19], [1.46, -0.085], [1.22, -0.03], [0.9, -0.034], [0.4, -0.066], [0, -0.095]];
  const shape = new Shape([...new SplineCurve(V(top)).getPoints(60), ...new SplineCurve(V(bottom)).getPoints(60)]);
  const geo = new ExtrudeGeometry(shape, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.014, bevelOffset: -0.012, bevelSegments: 4, curveSegments: 1 });
  geo.translate(0, 0, -0.015);
  geo.rotateY(Math.PI / 2); // now runs along -z
  return toCreasedNormals(geo, 0.7);
}

export const FRAME_COLORS = { black: '#0b0b0d', tortoise: '#4a1f0a', gold: '#d79a00', red: '#c22a12', white: '#efece2' };

export function createGlasses() {
  const frame = new MeshPhysicalMaterial({ color: FRAME_COLORS.black, roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.25 });
  const lens = new MeshPhysicalMaterial({ color: '#030304', roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity: 0.95, envMapIntensity: 1.15, side: DoubleSide });
  const metal = new MeshStandardMaterial({ color: '#e9e4d6', metalness: 1, roughness: 0.2, envMapIntensity: 1.6 });

  const group = new Group();
  const front = new Mesh(frontGeometry(), frame);
  group.add(front);

  const lenses = [-1, 1].map((side) => {
    const mesh = new Mesh(lensGeometry(side), lens);
    group.add(mesh);
    return mesh;
  });

  const armGeo = armGeometry();
  const pinGeo = new CapsuleGeometry(0.0125, 0.042, 6, 14).rotateZ(Math.PI / 2);
  const arms = [-1, 1].map((side) => {
    const pin = new Mesh(pinGeo, metal);
    pin.position.set(side * 0.925, 0.272, curveZ(0.925) + 0.066);
    pin.rotation.y = side * 0.2;
    group.add(pin);

    const pivot = new Group();
    pivot.position.set(side * 0.968, 0.215, curveZ(0.968) - 0.045);
    const arm = new Mesh(armGeo, frame);
    const hinge = new Mesh(new BoxGeometry(0.03, 0.09, 0.05), metal);
    hinge.position.set(-side * 0.03, 0, -0.01);
    const stud = new Mesh(pinGeo, metal);
    stud.rotation.y = Math.PI / 2;
    stud.position.set(side * 0.03, 0.012, -0.12);
    pivot.add(arm, hinge, stud);
    group.add(pivot);
    return pivot;
  });

  /** 0 = open, 1 = folded flat. The left arm closes first, as in real life. */
  const setFold = (f) => {
    const ease = (t) => t * t * (3 - 2 * t);
    const l = ease(Math.min(1, Math.max(0, f * 1.35)));
    const r = ease(Math.min(1, Math.max(0, f * 1.35 - 0.35)));
    arms[0].rotation.y = -0.05 - l * (Math.PI / 2 - 0.07);
    arms[1].rotation.y = 0.05 + r * (Math.PI / 2 - 0.13);
  };
  setFold(0);

  const setFrame = (name) => {
    frame.color.set(FRAME_COLORS[name] || name);
  };

  /** Text drawn inside each lens. draw(ctx, w, h) is called on demand. */
  const screens = [-1, 1].map((side) => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 420;
    const ctx = canvas.getContext('2d');
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
    const mesh = new Mesh(lensGeometry(side, 0.004, 0.99), new MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false, depthWrite: false }));
    mesh.visible = false;
    group.add(mesh);
    return {
      mesh,
      draw(fn) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        fn(ctx, canvas.width, canvas.height);
        texture.needsUpdate = true;
        mesh.visible = true;
      },
    };
  });

  return { group, arms, lenses, lens, frame, screens, setFold, setFrame };
}
