"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { tube } from "@/lib/tube";
import s from "./loader.module.css";

// Full-screen preloader: counts to 100 (holding at 90 until the 3D model has loaded),
// then lifts away and tells the hero to animate in.
export default function Loader() {
  const root = useRef<HTMLDivElement>(null);
  const [n, setN] = useState(0);

  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.documentElement.classList.add("is-loading");
    const state = { v: 0 };
    let done = false;

    const finish = () => {
      if (done) return;
      done = true;
      const tl = gsap.timeline({
        onComplete: () => {
          document.documentElement.classList.remove("is-loading");
          if (root.current) root.current.style.display = "none";
        },
      });
      tl.to(`.${s.inner}`, { opacity: 0, y: -20, duration: 0.4, ease: "power2.in" })
        .to(root.current, { yPercent: -100, duration: reduce ? 0.01 : 0.9, ease: "power4.inOut" }, "-=0.05")
        .add(() => dispatchEvent(new Event("loader-done")), "-=0.45");
    };

    const run = gsap.to(state, {
      v: 90,
      duration: reduce ? 0.2 : 1.6,
      ease: "power2.out",
      onUpdate: () => setN(Math.round(state.v)),
      onComplete: () => {
        // wait for the model, then run the last stretch
        const wait = () => {
          if (!tube.loaded) return void setTimeout(wait, 50);
          gsap.to(state, {
            v: 100,
            duration: 0.35,
            ease: "none",
            onUpdate: () => setN(Math.round(state.v)),
            onComplete: finish,
          });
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
          {String(n).padStart(3, "0")}
        </span>
        <span className={s.bar} aria-hidden>
          <span style={{ transform: `scaleX(${n / 100})` }} />
        </span>
      </div>
    </div>
  );
}
