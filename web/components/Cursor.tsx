"use client";

import { useEffect, useRef } from "react";
import s from "./cursor.module.css";

// Custom dot cursor (fine pointers only). Grows over links, buttons and the 3D tube.
export default function Cursor() {
  const dot = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!matchMedia("(pointer: fine)").matches) {
      // touch screens have no hover: whatever is under the finger grows instead (.tap-on in globals.css)
      let held: Element | null = null;
      let timer = 0;
      const release = () => {
        const el = held;
        timer = window.setTimeout(() => el?.classList.remove("tap-on"), 220); // long enough to see on a quick tap
      };
      const press = (e: PointerEvent) => {
        clearTimeout(timer);
        held?.classList.remove("tap-on");
        const t = e.target as Element;
        held = t.closest?.('[class*="cCard"]') ?? t.closest?.('a,button,p,h2,h3,li,dt,dd,label,[data-text],[class*="hero_word__"],[class*="hero_tag"]') ?? null;
        held?.classList.add("tap-on");
      };
      addEventListener("pointerdown", press);
      addEventListener("pointerup", release);
      addEventListener("pointercancel", release);
      return () => {
        clearTimeout(timer);
        removeEventListener("pointerdown", press);
        removeEventListener("pointerup", release);
        removeEventListener("pointercancel", release);
      };
    }
    document.documentElement.classList.add("has-cursor");
    let x = 0, y = 0, dx = 0, dy = 0, raf = 0;
    const hot = { link: false, tube: false, text: false };
    let zoomed: Element | null = null;
    const paint = () => {
      dot.current?.classList.toggle(s.hot, hot.link || hot.tube);
      dot.current?.classList.toggle(s.text, hot.text && !hot.link && !hot.tube);
    };
    const onMove = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      const t = e.target as Element;
      hot.link = !!t.closest?.("a,button,input,textarea,[data-hot]");
      // text anywhere on the page reacts: the ring swells and the hovered line grows
      const txt = t.closest?.('p,h2,h3,li,dt,dd,label,[data-text],[class*="hero_word__"],[class*="hero_tag"]') ?? null;
      hot.text = !!txt;
      const grow = txt && !hot.link ? txt : null;
      if (grow !== zoomed) {
        zoomed?.classList.remove("zoom-on");
        grow?.classList.add("zoom-on");
        zoomed = grow;
      }
      paint();
    };
    const onTube = (e: Event) => {
      hot.tube = (e as CustomEvent<boolean>).detail;
      paint();
    };
    const loop = () => {
      dx += (x - dx) * 0.2;
      dy += (y - dy) * 0.2;
      if (dot.current) dot.current.style.transform = `translate(${dx}px,${dy}px)`;
      raf = requestAnimationFrame(loop);
    };
    addEventListener("pointermove", onMove);
    addEventListener("tube-hover", onTube);
    loop();
    return () => {
      document.documentElement.classList.remove("has-cursor");
      removeEventListener("pointermove", onMove);
      removeEventListener("tube-hover", onTube);
      cancelAnimationFrame(raf);
    };
  }, []);

  return <div ref={dot} className={s.dot} aria-hidden />;
}
