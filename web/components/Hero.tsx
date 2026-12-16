"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGsap } from "./useGsap";
import { tube } from "@/lib/tube";
import s from "./hero.module.css";

const LINKS = [
  ["Story", "#story"],
  ["Concept", "#concept"],
  ["Founder", "#founder"],
  ["Journal", "#journal"],
];
const TAGS = ["Hydrogel", "20 ml", "Eye gel", "Made honestly"];

// Text that rolls up to a duplicate on hover.
function Roll({ children }: { children: string }) {
  return (
    <span className={s.roll} data-text={children}>
      <span>{children}</span>
    </span>
  );
}

export default function Hero() {
  const root = useRef<HTMLElement>(null);
  const [ready, setReady] = useState(false);

  // The hero animates in once the preloader has lifted.
  useEffect(() => {
    const go = () => {
      setReady(true);
      gsap.to(tube, { intro: 1, duration: 1.2, ease: "power2.out", delay: 0.2 });
    };
    addEventListener("loader-done", go);
    return () => removeEventListener("loader-done", go);
  }, []);

  useGsap(root, () => {
    gsap.registerPlugin(ScrollTrigger);
    // words drift apart and the headline fades as the hero scrolls away
    gsap.to(`.${s.word}:nth-child(1)`, {
      xPercent: -35,
      scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: true },
    });
    gsap.to(`.${s.word}:nth-child(2)`, {
      xPercent: 35,
      scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: true },
    });
    // floating tags at different speeds
    gsap.utils.toArray<HTMLElement>(`.${s.tag}`).forEach((el, i) => {
      gsap.to(el, {
        yPercent: -80 - i * 40,
        ease: "none",
        scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: true },
      });
    });
  });

  // magnetic pull for the buttons
  const magnet = (e: React.PointerEvent<HTMLElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.transform = `translate(${(e.clientX - b.left - b.width / 2) * 0.25}px,${(e.clientY - b.top - b.height / 2) * 0.25}px)`;
  };
  const unmagnet = (e: React.PointerEvent<HTMLElement>) => (e.currentTarget.style.transform = "");

  return (
    <section ref={root} id="top" className={`${s.hero} ${ready ? s.ready : ""}`}>
      <header className={s.nav}>
        <a href="#top" className={s.logo} aria-label="MuseAura home">
          <Roll>MUSEAURA</Roll>
        </a>
        <nav className={s.links}>
          {LINKS.map(([l, h]) => (
            <a key={l} href={h}>
              <Roll>{l}</Roll>
            </a>
          ))}
        </nav>
        <a href="#join" className={s.pill} onPointerMove={magnet} onPointerLeave={unmagnet}>
          <Roll>Early access</Roll>
        </a>
      </header>

      <h1 className={s.words} aria-label="MuseAura">
        <span className={s.word} aria-hidden>
          <i>MUSE</i>
        </span>
        <span className={s.word} aria-hidden>
          <i>AURA</i>
        </span>
      </h1>

      {TAGS.map((t, i) => (
        <span key={t} className={`${s.tag} ${s[`tag${i}`]}`} aria-hidden>
          {t}
        </span>
      ))}

      <aside className={s.left}>
        <p className={s.mono}>01 — Hydration Eye Gel</p>
        <p className={s.copy}>Truth over trends. A hydrogel for the skin around your eyes, made with nothing to hide.</p>
      </aside>

      <aside className={s.right}>
        <dl>
          <div><dt>Size</dt><dd>20 ml</dd></div>
          <div><dt>Format</dt><dd>Hydrogel</dd></div>
          <div><dt>Use</dt><dd>AM / PM</dd></div>
        </dl>
      </aside>

      <footer className={s.foot}>
        <span className={s.mono}>Scroll</span>
        <span className={s.line} aria-hidden />
        <a href="#join" className={s.cta} onPointerMove={magnet} onPointerLeave={unmagnet}>
          <Roll>Join the list</Roll>
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden><path d="M3 13 13 3M5 3h8v8" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
        </a>
      </footer>
    </section>
  );
}
