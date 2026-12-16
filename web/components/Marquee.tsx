"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGsap } from "./useGsap";
import s from "./sections.module.css";

const WORDS = ["Truth over trends", "Made honestly", "One gel for the eyes"];

// Endless strip that speeds up with scroll velocity.
export default function Marquee({ tone = "orchid" }: { tone?: "orchid" | "violet" }) {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  useGsap(root, () => {
    gsap.registerPlugin(ScrollTrigger);
    const tween = gsap.to(track.current, { xPercent: -50, duration: 28, ease: "none", repeat: -1 });
    ScrollTrigger.create({
      onUpdate: (self) => {
        gsap.to(tween, { timeScale: 1 + Math.min(Math.abs(self.getVelocity()) / 250, 6), duration: 0.2, overwrite: true });
        gsap.to(tween, { timeScale: 1, duration: 1, delay: 0.2, overwrite: false });
        // the tape leans with the scroll and springs back
        gsap.fromTo(root.current, { skewX: gsap.utils.clamp(-6, 6, self.getVelocity() / -400) }, { skewX: 0, duration: 1.2, ease: "elastic.out(1, 0.4)", overwrite: true });
      },
    });
  });
  return (
    <div ref={root} className={`${s.marquee} ${tone === "violet" ? s.marqueeViolet : ""}`} aria-hidden>
      <div ref={track} className={s.marqueeTrack}>
        {/* filled and outlined phrases alternate, joined by a small gel drop */}
        {[0, 1, 2, 3].flatMap((r) =>
          WORDS.map((w, i) => (
            <span key={`${r}${i}`} className={(r * 3 + i) % 2 ? s.mqOutline : ""}>
              {w}
              <i className={s.mqDrop} />
            </span>
          )),
        )}
      </div>
    </div>
  );
}
