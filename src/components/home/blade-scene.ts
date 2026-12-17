import * as THREE from "three";

/** The four 45°-cut silhouettes that make up the Inject wordmark's blocks. */
function bladeShape(kind: number, w: number, h: number): THREE.Shape {
  const c = Math.min(w, h) * 0.45;
  const s = new THREE.Shape();
  switch (kind % 4) {
    case 0: // rectangle, top-right corner cut
      s.moveTo(0, 0).lineTo(w, 0).lineTo(w, h - c).lineTo(w - c, h).lineTo(0, h);
      break;
    case 1: // parallelogram, the slash of the N
      s.moveTo(0, 0).lineTo(w - c, 0).lineTo(w, h).lineTo(c, h);
      break;
    case 2: // both diagonal corners cut
      s.moveTo(c, 0).lineTo(w, 0).lineTo(w, h - c).lineTo(w - c, h).lineTo(0, h).lineTo(0, c);
      break;
    default: // trapezoid, the foot of the J
      s.moveTo(0, 0).lineTo(w, 0).lineTo(w - c, h).lineTo(0, h);
  }
  s.closePath();
  return s;
}

type Blade = { mesh: THREE.Group; home: THREE.Vector3; spin: THREE.Vector3; phase: number };
type Flyer = { sprite: THREE.Sprite; speed: number; sway: number; phase: number; base: number };

export type BladeScene = {
  blades: Blade[];
  start(): void;
  stop(): void;
  renderOnce(): void;
  setPointer(x: number, y: number): void;
  resize(): void;
  dispose(): void;
};

export function createBladeScene(canvas: HTMLCanvasElement, butterflyUrl: string): BladeScene {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 16);

  scene.add(new THREE.AmbientLight(0xffffff, 0.35));
  const key = new THREE.PointLight(0xff0a8c, 90, 40, 1.6);
  key.position.set(-4, 3, 7);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xedeae6, 1.4);
  rim.position.set(6, 5, -2);
  scene.add(rim);

  const pink = new THREE.MeshStandardMaterial({ color: 0xff0a8c, roughness: 0.35, metalness: 0.15, emissive: 0x5a0030, emissiveIntensity: 0.6 });
  const graphite = new THREE.MeshStandardMaterial({ color: 0x232323, roughness: 0.55, metalness: 0.6 });
  const bone = new THREE.MeshStandardMaterial({ color: 0xedeae6, roughness: 0.6, metalness: 0.05 });
  const edge = new THREE.LineBasicMaterial({ color: 0xff0a8c, transparent: true, opacity: 0.55 });
  const disposables: { dispose(): void }[] = [pink, graphite, bone, edge];

  const world = new THREE.Group();
  scene.add(world);

  const rng = mulberry32(7);
  const blades: Blade[] = [];
  const COUNT = 16;
  for (let i = 0; i < COUNT; i++) {
    const w = 1.2 + rng() * 2.6;
    const h = 0.5 + rng() * 1.3;
    const geometry = new THREE.ExtrudeGeometry(bladeShape(i, w, h), { depth: 0.18 + rng() * 0.25, bevelEnabled: false });
    geometry.center();
    disposables.push(geometry);
    const material = i % 5 === 0 ? bone : i % 2 === 0 ? pink : graphite;
    const group = new THREE.Group();
    group.add(new THREE.Mesh(geometry, material));
    if (material === graphite) {
      const lines = new THREE.EdgesGeometry(geometry, 30);
      disposables.push(lines);
      group.add(new THREE.LineSegments(lines, edge));
    }
    // Spread on a loose ring, denser toward the center-left where the eye lands.
    const angle = (i / COUNT) * Math.PI * 2 + rng() * 0.4;
    const radius = 2.2 + rng() * 3.6;
    const home = new THREE.Vector3(Math.cos(angle) * radius * 1.25, Math.sin(angle) * radius * 0.8, -rng() * 5 + 1);
    group.position.copy(home);
    group.rotation.set(rng() * Math.PI, rng() * Math.PI, rng() * Math.PI);
    world.add(group);
    blades.push({ mesh: group, home, spin: new THREE.Vector3((rng() - 0.5) * 0.3, (rng() - 0.5) * 0.4, (rng() - 0.5) * 0.2), phase: rng() * Math.PI * 2 });
  }

  const flyers: Flyer[] = [];
  const texture = new THREE.TextureLoader().load(butterflyUrl);
  texture.colorSpace = THREE.SRGBColorSpace;
  disposables.push(texture);
  for (let i = 0; i < 9; i++) {
    const material = new THREE.SpriteMaterial({ map: texture, transparent: true, opacity: 0.55 + rng() * 0.45, depthWrite: false });
    disposables.push(material);
    const sprite = new THREE.Sprite(material);
    const base = 0.35 + rng() * 0.5;
    sprite.scale.set(base, base * 0.76, 1);
    sprite.position.set((rng() - 0.5) * 14, (rng() - 0.5) * 9, -rng() * 6 + 2);
    scene.add(sprite);
    flyers.push({ sprite, speed: 0.25 + rng() * 0.45, sway: 0.4 + rng() * 0.8, phase: rng() * 10, base });
  }

  const pointer = new THREE.Vector2();
  const eased = new THREE.Vector2();
  const timer = new THREE.Timer();
  let frame = 0;

  function tick(timestamp: number) {
    timer.update(timestamp);
    const dt = Math.min(timer.getDelta(), 0.05);
    const t = timer.getElapsed();
    eased.lerp(pointer, 1 - Math.pow(0.001, dt));
    world.rotation.y = eased.x * 0.35 + Math.sin(t * 0.08) * 0.15;
    world.rotation.x = -eased.y * 0.22;
    for (const b of blades) {
      b.mesh.rotation.x += b.spin.x * dt;
      b.mesh.rotation.y += b.spin.y * dt;
      b.mesh.rotation.z += b.spin.z * dt;
      b.mesh.position.y += Math.sin(t * 0.6 + b.phase) * 0.0025;
    }
    for (const f of flyers) {
      f.sprite.position.y += f.speed * dt;
      f.sprite.position.x += Math.sin(t * f.sway + f.phase) * 0.004;
      // Wing beat: squash the sprite horizontally.
      f.sprite.scale.x = f.base * (0.35 + Math.abs(Math.sin(t * 7 + f.phase)) * 0.65);
      if (f.sprite.position.y > 5.5) f.sprite.position.y = -5.5;
    }
    renderer.render(scene, camera);
    frame = requestAnimationFrame(tick);
  }

  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (w === 0 || h === 0) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Keep the composition framed on narrow screens.
    camera.position.z = w / h < 0.8 ? 19 : 15;
    camera.updateProjectionMatrix();
  }
  resize();

  return {
    blades,
    start() {
      if (frame) return;
      frame = requestAnimationFrame(tick);
    },
    stop() {
      cancelAnimationFrame(frame);
      frame = 0;
    },
    renderOnce() {
      renderer.render(scene, camera);
    },
    setPointer(x, y) {
      pointer.set(x, y);
    },
    resize,
    dispose() {
      cancelAnimationFrame(frame);
      timer.dispose();
      for (const d of disposables) d.dispose();
      renderer.dispose();
    },
  };
}

/** Small seeded PRNG so the composition is the same on every visit. */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
