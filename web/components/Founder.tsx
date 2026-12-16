"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGsap } from "./useGsap";
import s from "./sections.module.css";

const FACTS = [
  ["Chemistry first", "B.Sc. (Hons) Chemistry at Maitreyi College, University of Delhi, with computer science and data analysis alongside it."],
  ["Building since 2024", "Product research, formulation, testing and consumer feedback, all on the way to launch."],
  ["NSRCEL Women Startup Program", "Selected for the programme at IIM Bangalore in 2026."],
  ["Learning out loud", "Conversations with 15+ mentors, founders and industry professionals, and a venture registered under Udyam/MSME."],
];

const IMAGES = [
  ["/images/product-wide.webp", "MuseAura eye gel tube resting on its gingham box beside a drop of clear gel", "wide"],
  ["/images/gel-swatch.webp", "A drop of clear MuseAura hydrogel", "tall"],
  ["/images/tube-detail.webp", "MuseAura Eye Gel 20 ml lettering on the tube", "tall"],
];

// Quiet, airy section: masked headline lines, then cards that stack and shrink as the next arrives.
export default function Founder() {
  const root = useRef<HTMLElement>(null);
  useGsap(root, () => {
    gsap.registerPlugin(ScrollTrigger);
    gsap.from(`.${s.line} > span`, {
      yPercent: 110,
      duration: 1.1,
      ease: "power4.out",
      stagger: 0.12,
      scrollTrigger: { trigger: root.current, start: "top 60%" },
    });
    // images unveil with a mask, and drift at different speeds
    gsap.utils.toArray<HTMLElement>(`.${s.shot}`).forEach((el, i) => {
      gsap.from(el, {
        clipPath: "inset(100% 0 0 0)",
        duration: 1.3,
        ease: "power4.out",
        scrollTrigger: { trigger: el, start: "top 85%" },
      });
      gsap.fromTo(el.querySelector("img"), { scale: 1.25 }, { scale: 1, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true } });
      gsap.to(el, { yPercent: i % 2 ? -8 : 6, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true } });
    });
    const cards = gsap.utils.toArray<HTMLElement>(`.${s.fCard}`);
    cards.slice(0, -1).forEach((card, i) => {
      gsap.to(card, {
        scale: 0.92,
        ease: "none",
        scrollTrigger: { trigger: cards[i + 1], start: "top 75%", end: "top 25%", scrub: true },
      });
    });
  });
  return (
    <section ref={root} id="founder" className={s.founder}>
      <div className={s.fLeft}>
        <p className={s.mono}>04 — Founder</p>
        <h2 className={s.bigHeadLilac}>
          {["Why", "MuseAura", "began."].map((l) => (
            <span key={l} className={s.line}>
              <span>{l}</span>
            </span>
          ))}
        </h2>
      </div>
      <div className={s.fRight}>
        <p className={s.lead}>
          It began with tired eyes. Long days on a screen, and a shelf full of skincare with nothing made for the skin around the eyes.
        </p>
        <p className={s.body}>
          So we took the question into a college lab and worked on it with faculty guidance: one gel, made for one delicate area, explained honestly. No trend to chase, and no claim we can’t stand behind.
        </p>
        <p className={s.sign}>Nancy Bhardwaj, Founder</p>
        <a className={s.mail} href="mailto:nancy@museaura.in">nancy@museaura.in</a>
        <div className={s.shots}>
          {IMAGES.map(([src, alt, kind]) => (
            <figure key={src} className={`${s.shot} ${kind === "wide" ? s.shotWide : ""}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={alt} loading="lazy" />
            </figure>
          ))}
        </div>
        <div className={s.stack}>
          {FACTS.map(([t, d], i) => (
            <article key={t} className={s.fCard} style={{ top: `calc(16vh + ${i * 26}px)` }}>
              <span className={s.cardNum}>0{i + 1}</span>
              <h3>{t}</h3>
              <p>{d}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
