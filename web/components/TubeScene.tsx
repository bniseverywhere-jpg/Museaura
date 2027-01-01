"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import gsap from "gsap";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { tube } from "@/lib/tube";

// Fraction of the viewport height the tube fills at scale 1 (smaller on narrow screens).
const fill = (w: number, h: number) => (w / h < 0.8 ? 0.5 : 0.78);

// One fixed 3D tube for the whole page. Scroll animations drive `tube` (lib/tube.ts);
// hovering the tube itself makes it lift and tilt towards the cursor.
export default function TubeScene() {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current!;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 3)); // sharp phone screens are 3x, and the tube is large there
    renderer.toneMapping = THREE.NoToneMapping; // keep the texture's lavender true
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.54; // scene-level: material.envMapIntensity is ignored for scene.environment
    const key = new THREE.DirectionalLight(0xffffff, 0.34);
    key.position.set(2, 3, 4);
    scene.add(key);

    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    const holder = new THREE.Group(); // scroll-driven position / scale / spin
    const lean = new THREE.Group(); // hover lift and tilt
    holder.add(lean);
    scene.add(holder);

    let halfH = 1;
    let halfW = 1;
    const size = () => {
      const w = innerWidth;
      const h = innerHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.position.z = 2 / fill(w, h) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
      camera.updateProjectionMatrix();
      halfH = camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      halfW = halfH * camera.aspect;
    };
    size();
    addEventListener("resize", size);

    let model: THREE.Object3D | null = null;
    new GLTFLoader().load("/models/tube.glb", (gltf) => {
      const m = gltf.scene;
      const dim = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3());
      m.scale.setScalar(2 / Math.max(dim.x, dim.y, dim.z));
      m.position.sub(new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3()));
      m.traverse((o) => {
        const mat = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
        if (mat) {
          // no metal; a soft sheen only
          mat.metalness = 0;
          mat.roughness = 1; // fully matte, like the product photo
          mat.metalnessMap = null;
          mat.roughnessMap = null;
          if (mat.map) mat.map.anisotropy = renderer.capabilities.getMaxAnisotropy(); // keeps the thin lettering crisp
          mat.color.set(0xffffff); // the texture is the brand lavender; light level is tuned so the body renders at #decbe9
        }
      });
      lean.add(m);
      model = m;
      tube.loaded = true;
    });

    // hover
    const ray = new THREE.Raycaster();
    let over = false;
    let k = 0;
    let tilt = 0;
    let tiltTo = 0;
    let leave = 0;
    const onMove = (e: PointerEvent) => {
      if (!model) return;
      const nx = (e.clientX / innerWidth) * 2 - 1;
      const ny = -(e.clientY / innerHeight) * 2 + 1;
      ray.setFromCamera(new THREE.Vector2(nx, ny), camera);
      if (ray.intersectObject(model, true).length && tube.o * tube.intro > 0.5) {
        clearTimeout(leave);
        over = true;
        tiltTo = THREE.MathUtils.clamp(nx * 2, -1, 1);
        dispatchEvent(new CustomEvent("tube-hover", { detail: true }));
      } else if (over) {
        clearTimeout(leave); // short grace period so skimming the edge doesn't flicker
        leave = window.setTimeout(() => {
          over = false;
          tiltTo = 0;
          dispatchEvent(new CustomEvent("tube-hover", { detail: false }));
        }, 90);
      }
    };
    addEventListener("pointermove", onMove);

    const damp = (a: number, b: number, lambda: number, dt: number) => a + (b - a) * (1 - Math.exp(-lambda * dt));
    let last = performance.now();
    const tick = () => {
      const now = performance.now();
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      k = damp(k, over ? 1 : 0, 4, dt);
      tilt = damp(tilt, tiltTo, 3, dt);
      const e = k * k * (3 - 2 * k);
      const t = now / 1000; // slow idle drift so the tube is never frozen: a gentle float, sway and quarter-turn
      holder.position.set((tube.x + Math.sin(t * 0.45) * 0.012) * halfW, (tube.y + Math.sin(t * 0.7) * 0.028) * halfH, 0);
      holder.scale.setScalar(tube.s * (1 + 0.06 * e));
      holder.rotation.y = tube.rot + tilt * 0.5 * e - 0.15 + Math.sin(t * 0.4) * 0.3;
      holder.rotation.z = -0.35 + 0.2 * e + tube.roll + Math.sin(t * 0.55) * 0.07; // lean like the product photo
      el.style.opacity = String(tube.o * tube.intro);
      renderer.render(scene, camera);
    };
    gsap.ticker.add(tick);

    return () => {
      gsap.ticker.remove(tick);
      clearTimeout(leave);
      removeEventListener("resize", size);
      removeEventListener("pointermove", onMove);
      pmrem.dispose();
      renderer.dispose();
      el.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div
      ref={host}
      aria-hidden
      style={{ position: "fixed", inset: 0, zIndex: 60, pointerEvents: "none", opacity: 0, filter: "drop-shadow(0 22px 26px rgba(70, 40, 110, 0.22))" }}
    />
  );
}
