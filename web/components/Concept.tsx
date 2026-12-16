"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGsap } from "./useGsap";
import s from "./sections.module.css";

const PROBLEMS = [
  ["Thin skin, long screens", "The skin around your eyes is thinner and more sensitive than the rest of your face. Screen fatigue, dehydration and dark circles land there first."],
  ["Too many steps", "Treating every concern usually means layering several products. It takes time, costs more, and is hard to keep up."],
  ["Too little honesty", "Most of us buy on trends and big claims, without knowing what is in the product, how it works, or how long results really take."],
];
const PROMISES = [
  ["Researched", "Developed through lab research, with the active ingredients chosen to work together."],
  ["Simple", "One multifunctional hydrogel. One step, made for the eye area."],
  ["Honest", "Clear about what it does, what it doesn’t, and how long it takes."],
];

// Pinned horizontal scroll: intro, three problems, then the answer.
export default function Concept() {
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  useGsap(root, () => {
    gsap.registerPlugin(ScrollTrigger);
    const dist = () => track.current!.scrollWidth - innerWidth;
    gsap.to(track.current, {
      x: () => -dist(),
      ease: "none",
      scrollTrigger: { trigger: root.current, start: "top top", end: () => `+=${dist()}`, scrub: 0.8, pin: true, invalidateOnRefresh: true },
    });
  });
  return (
    <section ref={root} id="concept" className={s.concept}>
      <div ref={track} className={s.track}>
        <div className={s.cIntro}>
          <p className={s.mono}>03 — The concept</p>
          <h2 className={s.bigHead}>
            Why eye care.
            <br />
            Why this gel.
          </h2>
          <p className={s.hint}>Keep scrolling →</p>
        </div>
        {PROBLEMS.map(([t, d], i) => (
          <article key={t} className={s.cCard}>
            <span className={s.cardNum}>0{i + 1}</span>
            <div>
              <p className={s.mono}>The problem</p>
              <h3>{t}</h3>
              <p>{d}</p>
            </div>
          </article>
        ))}
        <div className={s.cAnswer}>
          <p className={s.mono}>The answer</p>
          <h2 className={s.answerHead}>
            One gel for the eyes, <em>honestly explained.</em>
          </h2>
          <ul>
            {PROMISES.map(([t, d]) => (
              <li key={t}>
                <h3>{t}</h3>
                <p>{d}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
