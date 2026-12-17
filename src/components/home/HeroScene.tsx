"use client";

import { useEffect, useRef, useState } from "react";

/** WebGL blades behind the hero. Loads three.js lazily, pauses offscreen, static under reduced motion. */
export function HeroScene() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const [{ createBladeScene }, { gsap }] = await Promise.all([import("./blade-scene"), import("gsap")]);
      if (disposed) return;

      let scene;
      try {
        scene = createBladeScene(canvas, "/brand/butterfly.png");
      } catch (error) {
        console.warn("[hero] WebGL unavailable, keeping static hero", error);
        return;
      }
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (reduce) {
        scene.renderOnce();
        setReady(true);
      } else {
        // The one orchestrated moment: blades converge from deep space onto their orbit.
        for (const b of scene.blades) {
          b.mesh.position.set(b.home.x * 3.2, b.home.y * 3.2, b.home.z - 18);
          gsap.to(b.mesh.position, { x: b.home.x, y: b.home.y, z: b.home.z, duration: 1.8, ease: "expo.out", delay: 0.15 + Math.random() * 0.35 });
        }
        scene.start();
        setReady(true);
      }

      const onPointer = (e: PointerEvent) => scene.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
      const resizeObserver = new ResizeObserver(() => {
        scene.resize();
        if (reduce) scene.renderOnce();
      });
      resizeObserver.observe(canvas);
      const visibility = new IntersectionObserver(([entry]) => {
        if (reduce) return;
        if (entry.isIntersecting && document.visibilityState === "visible") scene.start();
        else scene.stop();
      });
      visibility.observe(canvas);
      const onVisibility = () => (document.visibilityState === "visible" && !reduce ? scene.start() : scene.stop());
      if (!reduce) window.addEventListener("pointermove", onPointer, { passive: true });
      document.addEventListener("visibilitychange", onVisibility);

      cleanup = () => {
        window.removeEventListener("pointermove", onPointer);
        document.removeEventListener("visibilitychange", onVisibility);
        resizeObserver.disconnect();
        visibility.disconnect();
        gsap.killTweensOf(scene.blades.map((b) => b.mesh.position));
        scene.dispose();
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}
    />
  );
}
