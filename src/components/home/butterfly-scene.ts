import * as THREE from "three";

type Flyer = { sprite: THREE.Sprite; home: THREE.Vector3; speed: number; sway: number; phase: number; base: number };

export type ButterflyScene = {
  flyers: Flyer[];
  start(): void;
  stop(): void;
  renderOnce(): void;
  setPointer(x: number, y: number): void;
  resize(): void;
  dispose(): void;
};

const COUNT = 16;
const TOP = 6;

/** A drifting swarm of Inject butterflies, layered in depth so the pointer gives parallax. */
export function createButterflyScene(canvas: HTMLCanvasElement, butterflyUrl: string): ButterflyScene {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 15);

  const world = new THREE.Group();
  scene.add(world);

  const texture = new THREE.TextureLoader().load(butterflyUrl);
  texture.colorSpace = THREE.SRGBColorSpace;
  const disposables: { dispose(): void }[] = [texture];

  const rng = mulberry32(11);
  const flyers: Flyer[] = [];
  for (let i = 0; i < COUNT; i++) {
    const z = -rng() * 7 + 3;
    // Nearer butterflies are larger and more opaque; far ones read as haze.
    const near = (z + 4) / 7;
    const material = new THREE.SpriteMaterial({ map: texture, transparent: true, opacity: 0.35 + near * 0.6, depthWrite: false });
    disposables.push(material);
    const sprite = new THREE.Sprite(material);
    const base = 0.3 + near * 0.55 + rng() * 0.2;
    sprite.scale.set(base, base * 0.77, 1);
    const home = new THREE.Vector3((rng() - 0.5) * 12, (rng() - 0.5) * 2 * TOP, z);
    sprite.position.copy(home);
    world.add(sprite);
    flyers.push({ sprite, home, speed: 0.2 + rng() * 0.4, sway: 0.4 + rng() * 0.8, phase: rng() * 10, base });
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
    world.rotation.y = eased.x * 0.25;
    world.rotation.x = -eased.y * 0.15;
    for (const f of flyers) {
      f.sprite.position.y += f.speed * dt;
      f.sprite.position.x += Math.sin(t * f.sway + f.phase) * 0.005;
      // Wing beat: squash the sprite horizontally.
      f.sprite.scale.x = f.base * (0.3 + Math.abs(Math.sin(t * 6 + f.phase)) * 0.7);
      if (f.sprite.position.y > TOP) f.sprite.position.y = -TOP;
    }
    renderer.render(scene, camera);
    frame = requestAnimationFrame(tick);
  }

  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (w === 0 || h === 0) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();

  return {
    flyers,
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
