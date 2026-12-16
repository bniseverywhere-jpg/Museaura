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
const PHOTOS = [
  ["/images/lab-beakers.webp", "Borosilicate beakers of clear liquid on a lab bench"],
  ["/images/lab-powders.webp", "Ingredients weighed out on butter paper and watch glasses"],
  ["/images/lab-glassware.webp", "A tray of clear laboratory glassware"],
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
    const hold = () => innerHeight * 0.9; // the last panel stays on screen for a while instead of running off
    // one trigger pins the section for the slide plus the hold, another moves the track during the slide only
    const pin = ScrollTrigger.create({ trigger: root.current, start: "top top", end: () => `+=${dist() + hold()}`, pin: true, invalidateOnRefresh: true });
    const tween = gsap.to(track.current, {
      x: () => -dist(),
      ease: "none",
      scrollTrigger: {
        trigger: root.current,
        start: "top top",
        end: () => `+=${dist()}`,
        scrub: 0.8,
        invalidateOnRefresh: true,
        // the cards sway with the scroll speed and settle back with a spring
        onUpdate: (self) => {
          const v = gsap.utils.clamp(-7, 7, self.getVelocity() / -260);
          sway.forEach((q, i) => q(v * (i % 2 ? 1 : 0.7)));
        },
      },
    });
    const cards = gsap.utils.toArray<HTMLElement>(`.${s.cCard}`);
    const sway = cards.map((c) => gsap.quickTo(c, "rotation", { duration: 1.1, ease: "elastic.out(1, 0.35)" }));
    sway.forEach((q) => q(0));

    // text and photos spring in as each card slides into view
    const at = (trigger: Element) => ({ trigger, containerAnimation: tween, start: "left 85%", toggleActions: "play none none reverse" });
    cards.forEach((c) => {
      gsap.from(c, { y: 60, opacity: 0, duration: 0.9, ease: "back.out(1.6)", scrollTrigger: at(c) });
      const photo = c.querySelector("img");
      if (photo) gsap.from(photo, { scale: 1.3, duration: 1.4, ease: "power3.out", scrollTrigger: at(c) });
      gsap.from(c.querySelectorAll("h3, p"), { y: 34, opacity: 0, duration: 0.8, stagger: 0.09, delay: 0.15, ease: "back.out(1.8)", scrollTrigger: at(c) });
    });
    // inside each problem card the sentence fills in word by word as the card slides across, and the title opens up
    cards.forEach((c) => {
      const p = c.querySelector("p");
      const h = c.querySelector("h3");
      if (p && !p.dataset.split) {
        p.dataset.split = "1";
        const words = (p.textContent ?? "").split(/\s+/).filter(Boolean);
        p.textContent = "";
        const spans = words.map((w) => { const sp = document.createElement("span"); sp.textContent = w + " "; p.append(sp); return sp; });
        gsap.fromTo(spans, { opacity: 0.2 }, { opacity: 1, stagger: 0.06, ease: "none", scrollTrigger: { trigger: c, containerAnimation: tween, start: "left 88%", end: "left 30%", scrub: 0.4 } });
      }
      if (h) gsap.fromTo(h, { letterSpacing: "0.12em" }, { letterSpacing: "0em", ease: "none", scrollTrigger: { trigger: c, containerAnimation: tween, start: "left 92%", end: "left 45%", scrub: 0.4 } });
    });
    // the last panel does something different: the headline is wiped in, then the promises slide in one by one
    const ans = root.current!.querySelector<HTMLElement>(`.${s.cAnswer}`)!;
    const at2 = at(ans);
    gsap.from(ans.querySelector("h2"), { clipPath: "inset(0 100% 0 0)", x: -30, duration: 1.3, ease: "power3.inOut", scrollTrigger: at2 });
    // while the panel is held, the three promises rise in one after another as you scroll
    const lis = ans.querySelectorAll("li");
    const lit = gsap.timeline({ scrollTrigger: { start: () => pin.start + dist() * 0.97, end: () => pin.end, scrub: 0.6, invalidateOnRefresh: true } });
    lit.fromTo(lis, { y: 70, opacity: 0, scale: 0.94 }, { y: 0, opacity: 1, scale: 1, duration: 1, stagger: 0.9, ease: "back.out(1.4)" });
    const intro = root.current!.querySelector(`.${s.cIntro}`)!;
    gsap.from(intro.children, { y: 50, opacity: 0, duration: 1, stagger: 0.12, ease: "back.out(1.6)", delay: 0.2 });
  });
  return (
    <section ref={root} id="concept" className={s.concept}>
      <div ref={track} className={s.track}>
        <div className={s.cIntro}>
          <h2 className={s.bigHead}>
            Why eye care.
            <br />
            Why this gel.
          </h2>
          <p className={s.lede}>
            The skin around your eyes shows a long day first. So we started there, in the lab, with one question: what does it really need?
          </p>
        </div>
        {PROBLEMS.map(([t, d], i) => (
          <article key={t} className={s.cCard}>
            <div className={s.cPhoto}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={PHOTOS[i][0]} alt={PHOTOS[i][1]} loading="lazy" />
            </div>
            <div className={s.cText}>
              <h3>{t}</h3>
              <p>{d}</p>
            </div>
          </article>
        ))}
        <div className={s.cAnswer}>
         <div className={s.cAnswerCard}>
          <h2 className={s.answerHead}>
            One gel for the eyes, <span className={s.answerAccent}>honestly explained.</span>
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
      </div>
    </section>
  );
}
