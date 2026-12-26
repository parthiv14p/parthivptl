import {
  ACESFilmicToneMapping,
  AmbientLight,
  BackSide,
  BoxGeometry,
  Color,
  DirectionalLight,
  Mesh,
  MeshBasicMaterial,
  NeutralToneMapping,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  SphereGeometry,
  WebGLRenderer,
} from 'three';
import { dpr as sharp } from './quality.js';

/** A photo studio in numbers: big soft boxes in the dark, seen only as reflections. */
function studio(renderer, floor) {
  const scene = new Scene();
  scene.add(new Mesh(new SphereGeometry(20, 32, 16), new MeshBasicMaterial({ color: '#101012', side: BackSide })));
  const box = (w, h, x, y, z, power, color = '#ffffff') => {
    const m = new Mesh(new BoxGeometry(w, h, 0.1), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power) }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    scene.add(m);
  };
  box(11, 3.2, -1, 9, 6, 7);
  box(2, 9, -10, 2.5, 5, 5);
  box(1.4, 8, 10, 1, 3, 4);
  box(9, 1, 2, 4.2, 12, 2.4);
  box(14, 14, 0, -10, 2, 0.9, floor);
  box(12, 6, 0, 3, -12, 1.4, floor);
  const pmrem = new PMREMGenerator(renderer);
  const env = pmrem.fromScene(scene, 0.012).texture;
  pmrem.dispose();
  return env;
}

/**
 * A transparent stage where one unit is one CSS pixel and (0, 0) is the middle
 * of the canvas, so 3D objects can be lined up with the page around them.
 */
export function createStage(canvas, { floor = '#fec504', dpr = 2, preserve = false, fov = 9, vivid = false } = {}) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: preserve });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = vivid ? NeutralToneMapping : ACESFilmicToneMapping; // vivid keeps flat colours true
  renderer.toneMappingExposure = 1.05;

  const scene = new Scene();
  scene.environment = studio(renderer, floor);
  scene.add(new AmbientLight('#ffffff', 0.35));
  const key = new DirectionalLight('#ffffff', 2.2);
  key.position.set(-0.6, 1, 0.8);
  scene.add(key);

  const camera = new PerspectiveCamera(fov, 1, 10, 90000);
  const size = { w: 1, h: 1 };
  const resize = (w = canvas.clientWidth, h = canvas.clientHeight, ratio = sharp(dpr)) => {
    size.w = Math.max(1, w);
    size.h = Math.max(1, h);
    renderer.setPixelRatio(ratio);
    renderer.setSize(size.w, size.h, false);
    camera.aspect = size.w / size.h;
    const d = size.h / 2 / Math.tan((camera.fov * Math.PI) / 360);
    camera.position.set(0, 0, d);
    camera.near = d * 0.05;
    camera.far = d * 6;
    camera.updateProjectionMatrix();
  };
  resize();

  return {
    renderer,
    scene,
    camera,
    size,
    resize,
    render: () => renderer.render(scene, camera),
    /** The shaders are made in the background, not in the middle of a swipe. */
    ready: () => renderer.compileAsync(scene, camera).catch(() => {}),
    dispose() {
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
