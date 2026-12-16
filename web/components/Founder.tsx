"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGsap } from "./useGsap";
import s from "./sections.module.css";

const POINTS = [
  "Student at the University of Delhi, across chemistry, computer science and entrepreneurship",
  "Selected for the NSRCEL Women Startup Program, IIM Bangalore",
  "Registered under Udyam / MSME",
  "Learning from 15+ mentors, in regular interaction with industry experts, and in touch with 100+ founders from the NSRCEL community",
  "Building this MVP under expert supervision",
];

// One lab photograph, with the founder's note on a frosted-glass card above it.
export default function Founder() {
  const root = useRef<HTMLElement>(null);
  useGsap(root, () => {
    gsap.registerPlugin(ScrollTrigger);
    gsap.fromTo(`.${s.fImg}`, { scale: 1.06 }, { scale: 1, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: true } });
    gsap.from(`.${s.fGlass}`, { y: 80, opacity: 0, duration: 1.2, ease: "back.out(1.5)", scrollTrigger: { trigger: root.current, start: "top 55%" } });
    gsap.from(`.${s.fGlass} li`, { y: 16, opacity: 0, duration: 0.8, stagger: 0.09, ease: "power3.out", scrollTrigger: { trigger: root.current, start: "top 40%" } });
  });
  return (
    <section ref={root} id="founder" className={s.founder}>
      <div className={s.fStage}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={s.fImg} src="/images/lab-gloves.webp" alt="A folded lab coat, lavender gloves and safety glasses on a lab bench" />
        <div className={s.fGlass}>
          <h2 className={s.fHead}>About me</h2>
          <p className={s.fLead}>
            I&rsquo;m a student, building MuseAura, a science-led personal care brand that starts with the eye area.
          </p>
          <ul className={s.fList}>
            {POINTS.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <p className={s.fName}>Nancy Bhardwaj</p>
          <p className={s.fLinks}>
            <a href="mailto:nancy@museaura.in">nancy@museaura.in</a>
            <span aria-hidden> · </span>
            <a href="https://www.linkedin.com/in/nancy-801b913b4" target="_blank" rel="noreferrer">LinkedIn</a>
          </p>
        </div>
      </div>
    </section>
  );
}
