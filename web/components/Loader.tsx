"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { tube } from "@/lib/tube";
import s from "./loader.module.css";

// Full-screen preloader: counts to 100 (holding at 90 until the 3D model has loaded),
// then lifts away and tells the hero to animate in.
export default function Loader() {
  const root = useRef<HTMLDivElement>(null);
  const cols = useRef<(HTMLSpanElement | null)[]>([]);
  const bar = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.documentElement.classList.add("is-loading");
    const state = { v: 0 };
    let done = false;

    // Odometer: each digit is a column of 0-9 that rolls. The ones roll continuously and the tens and
    // hundreds nudge over just as the digit to their right wraps from 9 to 0.
    const render = () => {
      const v = state.v;
      // a digit only moves while the digit to its right wraps from 9 to 0 (the last `w` of that cycle)
      const ease = gsap.parseEase("power3.inOut");
      const lift = (x: number, w: number) => Math.floor(x) + ease(Math.min(Math.max((x % 1) - (1 - w), 0) / w, 1));
      const pos = [lift(v / 100, 0.01) % 10, lift(v / 10, 0.1) % 10, v % 10];
      pos.forEach((p, i) => cols.current[i] && gsap.set(cols.current[i], { yPercent: -p * 10 }));
      if (bar.current) bar.current.style.transform = `scaleX(${v / 100})`;
    };
    render();

    const finish = () => {
      if (done) return;
      done = true;
      const tl = gsap.timeline({
        onComplete: () => {
          document.documentElement.classList.remove("is-loading");
          if (root.current) root.current.style.display = "none";
        },
      });
      tl.to(`.${s.inner}`, { opacity: 0, y: -20, duration: 0.4, ease: "power2.in", delay: 0.25 })
        .to(root.current, { yPercent: -100, duration: reduce ? 0.01 : 0.9, ease: "power4.inOut" }, "-=0.05")
        .add(() => dispatchEvent(new Event("loader-done")), "-=0.45");
    };

    // a steady, eased climb to 92, then the last few numbers once the model is ready
    const run = gsap.to(state, {
      v: 92,
      duration: reduce ? 0.2 : 2.2,
      ease: "power2.inOut",
      onUpdate: render,
      onComplete: () => {
        const t0 = performance.now();
        const wait = () => {
          // on a slow connection don't hold the page hostage: continue after 9s, the tube fades in when it arrives
          if (!tube.loaded && performance.now() - t0 < 9000) return void setTimeout(wait, 50);
          gsap.to(state, { v: 100, duration: 0.7, ease: "power3.out", onUpdate: render, onComplete: finish });
        };
        wait();
      },
    });
    return () => {
      run.kill();
      document.documentElement.classList.remove("is-loading");
    };
  }, []);

  return (
    <div ref={root} className={s.loader} role="status" aria-label="Loading">
      <div className={s.inner}>
        <span className={s.brand}>MUSEAURA</span>
        <span className={s.count} aria-hidden>
          {[0, 1, 2].map((i) => (
            <span key={i} className={s.digit}>
              <span ref={(el) => void (cols.current[i] = el)} className={s.col}>
                {Array.from({ length: 10 }, (_, d) => (
                  <span key={d}>{d}</span>
                ))}
              </span>
            </span>
          ))}
        </span>
        <span className={s.bar} aria-hidden>
          <span ref={bar} style={{ transform: "scaleX(0)" }} />
        </span>
      </div>
    </div>
  );
}
