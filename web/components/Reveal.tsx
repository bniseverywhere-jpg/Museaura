"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

// Headings and short paragraphs spring up as they enter, with a little overshoot.
export default function Reveal() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const els = gsap.utils.toArray<HTMLElement>("#journal h2, #founder h2, #join > p");
      ScrollTrigger.batch(els, {
        start: "top 88%",
        once: true,
        onEnter: (b) => gsap.from(b, { y: 56, opacity: 0, scale: 0.94, duration: 1.1, ease: "back.out(1.9)", stagger: 0.12, overwrite: "auto" }),
      });
    });
    return () => mm.revert();
  }, []);
  return null;
}
