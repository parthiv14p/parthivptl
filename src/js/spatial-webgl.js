import * as THREE from 'three';
import { phone } from './quality.js';

/**
 * Real-Time Procedural Three.js 3D Discipline Sculpture Stage:
 * Renders 4 switchable interactive PBR scenes inside [data-cap-stage]:
 *  - 'software': 3-Tier Isometric Glass & Brass Product Stack + Telemetry Packets
 *  - 'web': Sculpted Iridescent Liquid-Gold TorusKnot + Orbital Gyroscope Rings
 *  - 'ai': Autonomous 3D Neural Polyhedron Constellation + Synaptic Data Pulses
 *  - 'brand': Golden-Ratio Architectural Rings + Specular Octahedron Core
 */
export function mountSpatialWebGL({ wrap, fallbackCanvas, initialMode = 'software' }) {
  const glCanvas = document.createElement('canvas');
  glCanvas.className = 'cap-spatial-canvas cap-webgl-canvas';
  glCanvas.setAttribute('aria-hidden', 'true');

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: glCanvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
  } catch {
    return null;
  }

  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  wrap.insertBefore(glCanvas, fallbackCanvas);
  fallbackCanvas.style.display = 'none';

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 40);
  camera.position.set(0, 0.18, 6.95);

  // Studio Three-Point Lighting
  const ambient = new THREE.AmbientLight(0xfefcf5, 0.72);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xfff4d2, 2.4);
  keyLight.position.set(4, 5, 6);
  scene.add(keyLight);

  const goldRim = new THREE.PointLight(0xfec504, 14, 18);
  goldRim.position.set(-3.2, 2.2, 2.8);
  scene.add(goldRim);

  const cyanRim = new THREE.PointLight(0x38bdf8, 11, 18);
  cyanRim.position.set(3.4, -2.1, 2.4);
  scene.add(cyanRim);

  const root = new THREE.Group();
  root.position.y = 0.2;
  scene.add(root);

  // Shared Studio PBR Materials
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfec504,
    metalness: 0.78,
    roughness: 0.22,
    emissive: 0x3b2a00,
    emissiveIntensity: 0.45,
  });

  const ivoryMat = new THREE.MeshStandardMaterial({
    color: 0xf7f5ee,
    metalness: 0.25,
    roughness: 0.28,
  });

  const obsidianMat = new THREE.MeshStandardMaterial({
    color: 0x16161d,
    metalness: 0.65,
    roughness: 0.32,
  });

  const cyanMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    metalness: 0.35,
    roughness: 0.2,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.85,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0.08,
    roughness: 0.14,
    transparent: true,
    opacity: 0.42,
    transmission: 0.35,
  });

  const pinkMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    metalness: 0.5,
    roughness: 0.28,
  });

  // =========================================================================
  // SCENE A: SOFTWARE & DIGITAL PRODUCTS (3-Tier Layered Isometric Architecture)
  // =========================================================================
  const softwareGroup = new THREE.Group();
  const stackTiers = [];
  const tierColors = [0xfec504, 0xf7f5ee, 0x38bdf8];
  const tierY = [0.95, 0, -0.95];

  tierY.forEach((y, i) => {
    const tier = new THREE.Group();
    tier.position.y = y;

    const slab = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.22, 1.55), obsidianMat);
    const frameEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(2.38, 0.24, 1.58)),
      new THREE.LineBasicMaterial({ color: tierColors[i], transparent: true, opacity: 0.9 })
    );

    const accentStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.06, 0.18),
      new THREE.MeshStandardMaterial({
        color: tierColors[i],
        emissive: tierColors[i],
        emissiveIntensity: 0.45,
        roughness: 0.25,
      })
    );
    accentStrip.position.set(-0.48, 0.13, 0.48);

    const ledDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 16, 16),
      i === 0 ? goldMat : i === 1 ? ivoryMat : cyanMat
    );
    ledDot.position.set(0.86, 0.14, 0.48);

    tier.add(slab, frameEdges, accentStrip, ledDot);
    softwareGroup.add(tier);
    stackTiers.push(tier);
  });

  // Vertical Fiber Pillars & Traveling Data Packets
  const softwarePackets = [];
  [-0.78, 0.78].forEach((px, idx) => {
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 2.2, 12),
      new THREE.MeshBasicMaterial({ color: idx === 0 ? 0xfec504 : 0x38bdf8, transparent: true, opacity: 0.36 })
    );
    pillar.position.set(px, 0, 0);
    softwareGroup.add(pillar);

    const packet = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 16), idx === 0 ? goldMat : cyanMat);
    packet.position.set(px, 0, 0);
    softwareGroup.add(packet);
    softwarePackets.push({ mesh: packet, dir: idx === 0 ? -1 : 1, x: px });
  });
  softwareGroup.rotation.set(0.32, -0.45, 0);

  // =========================================================================
  // SCENE B: WEB DEVELOPMENT (Liquid-Gold TorusKnot + Orbital Glass Gyroscope)
  // =========================================================================
  const webGroup = new THREE.Group();
  const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(0.76, 0.22, 128, 24), goldMat);
  const webRingOuter = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.032, 16, 72), cyanMat);
  const webRingMid = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.025, 16, 64), ivoryMat);
  const glassOrb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 1), glassMat);
  webRingOuter.rotation.x = Math.PI * 0.32;
  webRingMid.rotation.y = Math.PI * 0.38;
  webGroup.add(knot, webRingOuter, webRingMid, glassOrb);

  // =========================================================================
  // SCENE C: AI & AUTOMATION (Neural Polyhedron Constellation + Synapses)
  // =========================================================================
  const aiGroup = new THREE.Group();
  const aiCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), goldMat);
  const aiWire = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.26, 0)),
    new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72 })
  );
  aiGroup.add(aiCore, aiWire);

  // Place glowing synaptic node spheres at Icosahedron outer vertices
  const posAttr = new THREE.IcosahedronGeometry(1.26, 0).attributes.position;
  const seenVerts = new Set();
  const aiNodes = [];
  for (let i = 0; i < posAttr.count; i++) {
    const vx = Number(posAttr.getX(i).toFixed(2));
    const vy = Number(posAttr.getY(i).toFixed(2));
    const vz = Number(posAttr.getZ(i).toFixed(2));
    const key = `${vx},${vy},${vz}`;
    if (seenVerts.has(key)) continue;
    seenVerts.add(key);
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 16, 16),
      seenVerts.size % 3 === 0 ? goldMat : cyanMat
    );
    sphere.position.set(vx, vy, vz);
    aiGroup.add(sphere);
    aiNodes.push({ mesh: sphere, base: new THREE.Vector3(vx, vy, vz), phase: seenVerts.size * 0.65 });
  }

  // =========================================================================
  // SCENE D: BRANDING & VISUAL DESIGN (Swiss Golden-Ratio Sculpture)
  // =========================================================================
  const brandGroup = new THREE.Group();
  const discGold = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.14, 24, 64), goldMat);
  const discIvory = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.08, 20, 56), ivoryMat);
  discIvory.rotation.y = Math.PI * 0.35;
  const jewel = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 0), pinkMat);
  const swatches = [0xfec504, 0x38bdf8, 0xf7f5ee, 0xf43f5e];
  const swatchSpheres = [];
  swatches.forEach((hex, i) => {
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 18, 18),
      new THREE.MeshStandardMaterial({ color: hex, metalness: 0.4, roughness: 0.2 })
    );
    const ang = (i / swatches.length) * Math.PI * 2;
    dot.position.set(Math.cos(ang) * 1.4, Math.sin(ang) * 1.4, 0);
    brandGroup.add(dot);
    swatchSpheres.push({ mesh: dot, baseAngle: ang });
  });
  brandGroup.add(discGold, discIvory, jewel);

  const GROUPS = {
    software: softwareGroup,
    web: webGroup,
    ai: aiGroup,
    brand: brandGroup,
  };

  Object.entries(GROUPS).forEach(([k, g]) => {
    g.visible = k === initialMode;
    g.scale.setScalar(k === initialMode ? 1 : 0.01);
    root.add(g);
  });

  // State & Controls
  let mode = GROUPS[initialMode] ? initialMode : 'software';
  let wrapRect = wrap.getBoundingClientRect();
  let isVisible = false;
  let rafId = null;
  let t = 0;
  let pointerX = 0;
  let pointerY = 0;
  let targetPX = 0;
  let targetPY = 0;
  let isDragging = false;
  let dragVelY = 0.005;
  let odd = false;
  let spinY = 0;
  let lastX = 0;

  function sizeRenderer() {
    wrapRect = wrap.getBoundingClientRect();
    const w = Math.max(240, wrap.clientWidth); // layout size: the phone around it may be turning
    const h = Math.max(240, wrap.clientHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, phone ? 1.5 : 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = w < 390 ? 7.45 : 6.95;
    camera.updateProjectionMatrix();
  }

  sizeRenderer();
  const ro = new ResizeObserver(sizeRenderer);
  ro.observe(wrap);

  wrap.addEventListener('pointerdown', (e) => {
    isDragging = true;
    lastX = e.clientX;
  });

  window.addEventListener(
    'pointermove',
    (e) => {
      if (isDragging) {
        dragVelY = (e.clientX - lastX) * 0.008;
        lastX = e.clientX;
        return;
      }
      if (!isVisible || document.hidden) return;
      targetPX = Math.max(-1, Math.min(1, ((e.clientX - wrapRect.left) / Math.max(1, wrapRect.width) - 0.5) * 2));
      targetPY = Math.max(-1, Math.min(1, ((e.clientY - wrapRect.top) / Math.max(1, wrapRect.height) - 0.5) * 2));
    },
    { passive: true }
  );

  window.addEventListener('pointerup', () => {
    isDragging = false;
  });

  // It only turns while its screen of the phone is the one that is shown
  const host = wrap.closest('[data-tel-screen]');
  let near = false;
  const wake = () => {
    isVisible = near && (!host || host.classList.contains('is-on'));
    if (isVisible && !rafId && !document.hidden) {
      wrapRect = wrap.getBoundingClientRect();
      rafId = requestAnimationFrame(render);
    } else if (!isVisible && rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  };
  if (host) new MutationObserver(wake).observe(host, { attributes: true, attributeFilter: ['class'] });

  const io = new IntersectionObserver(
    (entries) => {
      near = entries[0].isIntersecting;
      wake();
    },
    { rootMargin: '180px', threshold: 0.02 }
  );
  io.observe(wrap);

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && isVisible && !rafId) {
      rafId = requestAnimationFrame(render);
    } else if (document.hidden && rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  });

  function setMode(nextMode) {
    if (!GROUPS[nextMode] || mode === nextMode) return;
    mode = nextMode;
    Object.entries(GROUPS).forEach(([k, g]) => {
      g.visible = k === mode;
      if (k === mode) g.scale.setScalar(0.84);
    });
    dragVelY = 0.055;
  }

  function addImpulse(vel = 0.03) {
    dragVelY += vel;
  }

  function render() {
    rafId = null;
    if (!isVisible || document.hidden) return;

    t += 0.016;
    dragVelY += (0.0045 - dragVelY) * 0.05;
    spinY += dragVelY;
    pointerX += (targetPX - pointerX) * 0.08;
    pointerY += (targetPY - pointerY) * 0.08;

    root.rotation.y += (spinY * 0.4 + pointerX * 0.45 - root.rotation.y) * 0.14;
    root.rotation.x += (pointerY * 0.28 - root.rotation.x) * 0.14;

    const activeGroup = GROUPS[mode];
    if (activeGroup) {
      const s = activeGroup.scale.x;
      if (s < 0.999) {
        const nextS = s + (1 - s) * 0.16;
        activeGroup.scale.setScalar(nextS);
      } else if (s !== 1) {
        activeGroup.scale.setScalar(1);
      }
    }

    // Scene-specific procedural kinetic motion
    if (mode === 'software') {
      stackTiers.forEach((tier, i) => {
        tier.position.y = tierY[i] + Math.sin(t * 2 + i * 1.1) * 0.09;
      });
      softwarePackets.forEach((pk, idx) => {
        const prog = ((t * 0.65 + idx * 0.5) % 1);
        pk.mesh.position.y = (pk.dir > 0 ? -1 + prog * 2 : 1 - prog * 2) * 1.05;
      });
    } else if (mode === 'web') {
      knot.rotation.x = t * 0.45;
      knot.rotation.y = t * 0.62;
      webRingOuter.rotation.z = t * 0.38;
      webRingMid.rotation.x = -t * 0.42;
      glassOrb.rotation.y = -t * 0.3;
    } else if (mode === 'ai') {
      aiCore.rotation.y = t * 0.9;
      aiCore.rotation.x = t * 0.5;
      aiWire.rotation.y = -t * 0.28;
      aiNodes.forEach((n) => {
        const pulse = 1 + Math.sin(t * 3 + n.phase) * 0.18;
        n.mesh.scale.setScalar(pulse);
      });
    } else if (mode === 'brand') {
      discGold.rotation.x = Math.sin(t * 0.7) * 0.35;
      discGold.rotation.y = t * 0.45;
      discIvory.rotation.z = -t * 0.55;
      jewel.rotation.x = t * 0.7;
      jewel.rotation.y = t * 0.85;
      swatchSpheres.forEach((sw, i) => {
        const a = sw.baseAngle + t * 0.55;
        sw.mesh.position.set(Math.cos(a) * 1.42, Math.sin(a) * 1.42, Math.sin(t * 1.6 + i) * 0.22);
      });
    }

    // A phone draws every second frame; the eye does not see it, the battery does
    odd = !odd;
    if (!phone || odd) renderer.render(scene, camera);
    rafId = requestAnimationFrame(render);
  }

  // Everything is built now, not when it comes on the screen
  renderer.compileAsync(scene, camera).then(() => renderer.render(scene, camera), () => {});

  return {
    setMode,
    addImpulse,
  };
}
