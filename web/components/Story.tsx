"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGsap } from "./useGsap";
import s from "./sections.module.css";

const TEXT =
  "Every brand has a story. Ours begins with the most honest parts of us. We looked at tired eyes, crowded shelves and big claims, and chose to make one gel and tell the truth about it.";
const HIGHLIGHT = new Set(["most", "honest", "truth"]);

// Pinned, giant paragraph that lights up word by word as you scroll.
export default function Story() {
  const root = useRef<HTMLElement>(null);
  useGsap(root, () => {
    gsap.registerPlugin(ScrollTrigger);
    gsap.fromTo(
      `.${s.w}`,
      { opacity: 0.18 },
      {
        opacity: 1,
        stagger: 0.12,
        ease: "none",
        scrollTrigger: { trigger: root.current, start: "top top", end: "+=140%", scrub: 0.6, pin: true },
      },
    );
  });
  return (
    <section ref={root} id="story" className={s.story}>
      <p className={s.mono}>02 — Our story</p>
      <p className={s.storyText}>
        {TEXT.split(" ").map((w, i) => (
          <span key={i} className={`${s.w} ${HIGHLIGHT.has(w.replace(/[.,]/g, "").toLowerCase()) ? s.hl : ""}`}>
            {w}{" "}
          </span>
        ))}
      </p>
    </section>
  );
}
