"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGsap } from "./useGsap";
import s from "./sections.module.css";

const ENTRIES = [
  ["Research", "Why the skin around your eyes is different"],
  ["Education", "How to read an ingredient list"],
  ["Behind the scenes", "Notes from the lab bench"],
];

export default function Journal() {
  const root = useRef<HTMLElement>(null);
  useGsap(root, () => {
    gsap.registerPlugin(ScrollTrigger);
    gsap.from(`.${s.jRow}`, {
      clipPath: "inset(0 0 100% 0)",
      yPercent: 30,
      opacity: 0,
      duration: 1,
      ease: "power3.out",
      stagger: 0.15,
      scrollTrigger: { trigger: root.current, start: "top 55%" },
    });
  });
  return (
    <section ref={root} id="journal" className={s.journal}>
      <div className={s.jHead}>
        <h2 className={s.bigHead}>
          Behind the
          <br />
          scenes.
        </h2>
      </div>
      <ul className={s.jList}>
        {ENTRIES.map(([tag, title]) => (
          <li key={title} className={s.jRow} data-hot>
            <span className={s.jTitle}>{title}</span>
            <span className={s.jTag}>{tag}</span>
            <span className={s.jSoon}>Soon</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
