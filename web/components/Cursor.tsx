"use client";

import { useEffect, useRef } from "react";
import s from "./cursor.module.css";

// Custom dot cursor (fine pointers only). Grows over links, buttons and the 3D tube.
export default function Cursor() {
  const dot = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!matchMedia("(pointer: fine)").matches) return;
    document.documentElement.classList.add("has-cursor");
    let x = 0, y = 0, dx = 0, dy = 0, raf = 0;
    const hot = { link: false, tube: false };
    const paint = () => dot.current?.classList.toggle(s.hot, hot.link || hot.tube);
    const onMove = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      hot.link = !!(e.target as Element).closest?.("a,button,input,textarea,[data-hot]");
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
