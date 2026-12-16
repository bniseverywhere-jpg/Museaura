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
    let gap = { y: 0.18, s: 0.6 }; // phone only: where the empty space between MUSE and AURA is, and how big the tube may be there
    const measure = () => {
      const w = document.querySelectorAll<HTMLElement>('[class*="hero_word__"]');
      if (w.length < 2) return;
      const top = w[0].getBoundingClientRect().bottom + scrollY;
      const bottom = w[1].getBoundingClientRect().top + scrollY;
      const vh = innerHeight;
      gap = { y: (vh / 2 - (top + bottom) / 2) / (vh / 2), s: Math.min(0.7, Math.max(0.22, ((bottom - top) * 0.95) / 466)) };
    };
    measure();
    addEventListener("resize", measure);
    setTimeout(measure, 1500); // fonts and layout have settled by then

    const update = () => {
      story ??= document.querySelector("#story");
      founder ??= document.querySelector("#founder");
      join ??= document.querySelector("#join");
      if (!story || !founder || !join) return;
      const vh = innerHeight;
      const narrow = innerWidth < 800; // on a phone the tube is a bit smaller so it clears the words
      const a = clamp(1 - story.getBoundingClientRect().top / vh); // hero -> corner
      const fade = clamp((0.9 * vh - founder.getBoundingClientRect().top) / (0.5 * vh)); // leaves at founder
      const j = clamp((vh - join.getBoundingClientRect().top) / (0.75 * vh)); // returns large at the end
      tube.x = j > 0 ? lerp(0.8, 0.62, j) : 0.01 + 0.79 * a;
      tube.y = j > 0 ? lerp(-0.62, 0.14, j) : lerp(narrow ? gap.y : 0, -0.62, a);
      tube.s = j > 0 ? lerp(0.3, narrow ? 0.42 : 0.6, j) : lerp(narrow ? gap.s : 1, 0.3, a);
      tube.o = narrow ? 1 - fade : Math.max(1 - fade, j); // on a phone there is no room for it beside the sign-up form
      tube.roll = 0;
      tube.rot = Math.sin(scrollY / 700) * 0.2; // a gentle sway, no spinning
    };
    gsap.ticker.add(update);
    return () => {
      gsap.ticker.remove(update);
      removeEventListener("resize", measure);
    };
  }, []);
  return null;
}
