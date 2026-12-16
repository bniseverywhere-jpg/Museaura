"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { tube } from "@/lib/tube";

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// Choreography of the single 3D tube across the page (renders nothing).
// Each frame it reads where the sections are and derives the tube state from that,
// so the state is always correct, whatever the scroll position or reload.
export default function TubeScroll() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let story: Element | null = null;
    let founder: Element | null = null;
    let join: Element | null = null;

    const update = () => {
      story ??= document.querySelector("#story");
      founder ??= document.querySelector("#founder");
      join ??= document.querySelector("#join");
      if (!story || !founder || !join) return;
      const vh = innerHeight;
      const a = clamp(1 - story.getBoundingClientRect().top / vh); // hero -> corner
      const fade = clamp((0.9 * vh - founder.getBoundingClientRect().top) / (0.5 * vh)); // leaves at founder
      const j = clamp((vh - join.getBoundingClientRect().top) / (0.75 * vh)); // returns large at the end
      tube.x = j > 0 ? lerp(0.8, 0, j) : 0.8 * a;
      tube.y = j > 0 ? lerp(-0.62, 0.14, j) : -0.62 * a;
      tube.s = j > 0 ? lerp(0.3, 0.72, j) : lerp(1, 0.3, a);
      tube.o = Math.max(1 - fade, j);
      const max = document.documentElement.scrollHeight - vh;
      tube.rot = (max > 0 ? scrollY / max : 0) * Math.PI * 10;
    };
    gsap.ticker.add(update);
    return () => gsap.ticker.remove(update);
  }, []);
  return null;
}
