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
      // award-style unfold: each section opens from an inset rounded card to full width as you scroll into it
      const unfold = (sel: string, end: string) =>
        gsap.fromTo(sel, { clipPath: "inset(7% 4% 0% 4% round 28px)" }, { clipPath: "inset(0% 0% 0% 0% round 0px)", ease: "none", scrollTrigger: { trigger: sel, start: "top 95%", end, scrub: 0.5 } });
      unfold("#journal", "top 45%");
      unfold("#say", "top 45%");
      unfold("#join", "top 40%");
      // the lab photo opens up the same way
      gsap.fromTo("#founder > div", { clipPath: "inset(10% 6% 10% 6% round 24px)" }, { clipPath: "inset(0% 0% 0% 0% round 12px)", ease: "none", scrollTrigger: { trigger: "#founder", start: "top 90%", end: "top 25%", scrub: 0.5 } });
      // headings: every word slides up out of its own mask
      const split = (el: HTMLElement) => {
        if (el.dataset.split) return [] as HTMLElement[];
        el.dataset.split = "1";
        const inner: HTMLElement[] = [];
        [...el.childNodes].forEach((n) => {
          if (n.nodeType !== 3) return;
          const frag = document.createDocumentFragment();
          (n.textContent ?? "").split(/(\s+)/).forEach((w) => {
            if (!w) return;
            if (/^\s+$/.test(w)) return frag.append(" ");
            const o = document.createElement("span");
            o.style.cssText = "display:inline-block;overflow:hidden;vertical-align:top;padding-bottom:0.1em";
            const i = document.createElement("span");
            i.style.display = "inline-block";
            i.textContent = w;
            o.append(i);
            frag.append(o);
            inner.push(i);
          });
          n.replaceWith(frag);
        });
        return inner;
      };
      gsap.utils.toArray<HTMLElement>("#founder h2").forEach((h) => {
        const w = split(h);
        if (w.length) gsap.from(w, { yPercent: 115, duration: 1.1, ease: "power4.out", stagger: 0.08, scrollTrigger: { trigger: h, start: "top 88%", toggleActions: "play none none reverse" } });
      });
      // the About me intro fills in word by word as you scroll
      const lead = document.querySelector<HTMLElement>("#founder p");
      if (lead && !lead.dataset.split) {
        lead.dataset.split = "1";
        const words = (lead.textContent ?? "").split(/\s+/).filter(Boolean);
        lead.textContent = "";
        const spans = words.map((w) => {
          const sp = document.createElement("span");
          sp.textContent = w + " ";
          lead.append(sp);
          return sp;
        });
        gsap.fromTo(spans, { opacity: 0.18 }, { opacity: 1, stagger: 0.08, ease: "none", scrollTrigger: { trigger: "#founder", start: "top 45%", end: "top -10%", scrub: 0.4 } });
      }

      // scroll-linked entrances that always finish in the resting, aligned position, so the layout stays symmetrical
      gsap.utils.toArray<HTMLElement>("#founder li").forEach((li) => gsap.fromTo(li, { x: -22, opacity: 0.15 }, { x: 0, opacity: 1, ease: "none", scrollTrigger: { trigger: li, start: "top 96%", end: "top 62%", scrub: 0.4 } }));
      gsap.fromTo('#founder [class*="fName"]', { opacity: 0.2 }, { opacity: 1, ease: "none", scrollTrigger: { trigger: '#founder [class*="fName"]', start: "top 98%", end: "top 70%", scrub: 0.4 } });
      // Behind the scenes: each row's title is wiped in from the left and its label settles, all in place
      gsap.utils.toArray<HTMLElement>('#journal [class*="jRow"]').forEach((row) => {
        const t = row.querySelector('[class*="jTitle"]');
        const tag = row.querySelector('[class*="jTag"]');
        if (t) gsap.fromTo(t, { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", ease: "none", scrollTrigger: { trigger: row, start: "top 95%", end: "top 55%", scrub: 0.5 } });
        if (tag) gsap.fromTo(tag, { opacity: 0.2 }, { opacity: 1, ease: "none", scrollTrigger: { trigger: row, start: "top 98%", end: "top 70%", scrub: 0.4 } });
      });
      const els = gsap.utils.toArray<HTMLElement>("#join > p");
      ScrollTrigger.batch(els, {
        start: "top 88%",
        onEnter: (b) => gsap.fromTo(b, { y: 56, opacity: 0, scale: 0.94 }, { y: 0, opacity: 1, scale: 1, duration: 1.1, ease: "back.out(1.9)", stagger: 0.12, overwrite: "auto" }),
        onLeaveBack: (b) => gsap.to(b, { y: 56, opacity: 0, scale: 0.94, duration: 0.5, ease: "power2.in", overwrite: "auto" }),
      });
    });
    return () => mm.revert();
  }, []);
  return null;
}
