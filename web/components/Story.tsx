"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGsap } from "./useGsap";
import s from "./story.module.css";

// [[double brackets]] mark the phrases the thread travels through.
const LINES: [string, string][] = [
  ["big", "Every brand has a story."],
  ["big", "Ours begins with the [[most honest]] parts of us."],
  ["big", "[[Eyes don’t lie.]] Neither should we."],
  ["lede", "We looked at [[tired eyes]], [[crowded shelves]] and [[big claims]], and chose to make [[one gel]] and tell [[the truth]] about it."],
];

const words = (text: string, key: string) =>
  text.split(/(\s+)/).map((t, i) => (/^\s+$/.test(t) ? " " : t ? <span key={key + i} className={s.w}>{t}</span> : null));

const render = (line: string, li: number) =>
  line.split(/(\[\[.*?\]\])/).map((p, i) =>
    p.startsWith("[[") ? (
      <mark key={i} className={s.mk}>{words(p.slice(2, -2), `${li}${i}`)}</mark>
    ) : (
      words(p, `${li}${i}`)
    ),
  );

// Pinned story: a thread draws itself through the key phrases as you scroll, and each one lights up when it arrives.
export default function Story() {
  const root = useRef<HTMLElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  useGsap(root, () => {
    gsap.registerPlugin(ScrollTrigger);
    const sec = root.current!;
    const path = svg.current!.querySelector("path")!;
    const tip = svg.current!.querySelector<SVGCircleElement>(`.${s.tip}`)!;
    const nodeG = svg.current!.querySelector("g")!;
    const wordEls = [...sec.querySelectorAll<HTMLElement>(`.${s.w}`)];
    const marks = [...sec.querySelectorAll<HTMLElement>(`.${s.mk}`)];
    let len = 1;
    let built = false;
    let stops: number[] = []; // thread length at which each phrase lights up
    let p = 0;

    // The thread passes just under each highlighted phrase, in reading order.
    const build = () => {
      const r = sec.getBoundingClientRect();
      const P = marks.map((m) => {
        const b = m.getBoundingClientRect();
        return { x: b.left + b.width / 2 - r.left, y: b.bottom - r.top + 4 };
      });
      P.unshift({ x: P[0].x - 120, y: P[0].y - 150 });
      P.push({ x: P[P.length - 1].x + 120, y: r.height + 60 });
      let d = `M${P[0].x},${P[0].y}`;
      for (let i = 0; i < P.length - 1; i++) {
        const a = P[Math.max(i - 1, 0)], b = P[i], c = P[i + 1], e = P[Math.min(i + 2, P.length - 1)];
        d += ` C${b.x + (c.x - a.x) / 8},${b.y + (c.y - a.y) / 8} ${c.x - (e.x - b.x) / 8},${c.y - (e.y - b.y) / 8} ${c.x},${c.y}`;
      }
      svg.current!.setAttribute("viewBox", `0 0 ${r.width} ${r.height}`);
      path.setAttribute("d", d);
      len = path.getTotalLength();
      path.style.strokeDasharray = `${len}`;
      const N = 400;
      let from = 0;
      stops = marks.map((_, k) => {
        const pt = P[k + 1];
        let best = from, bd = Infinity;
        for (let i = from; i <= N; i++) {
          const o = path.getPointAtLength((i / N) * len);
          const dd = (o.x - pt.x) ** 2 + (o.y - pt.y) ** 2;
          if (dd < bd) { bd = dd; best = i; }
        }
        from = best;
        return (best / N) * len;
      });
      built = true;
      nodeG.innerHTML = marks.map((_, k) => `<circle class="${s.node}" cx="${P[k + 1].x}" cy="${P[k + 1].y}" r="5"/>`).join("");
    };

    const draw = () => {
      if (!built) return; // a scroll frame can arrive before the first layout pass
      const at = p * len;
      path.style.strokeDashoffset = `${len - at}`;
      const o = path.getPointAtLength(at);
      tip.setAttribute("cx", `${o.x}`);
      tip.setAttribute("cy", `${o.y}`);
      tip.style.opacity = p > 0.002 && p < 0.995 ? "1" : "0";
      marks.forEach((m, i) => {
        const on = at >= stops[i] - 6;
        m.classList.toggle(s.on, on);
      });
      [...nodeG.children].forEach((n, k) => n.classList.toggle(s.nodeOn, at >= stops[k] - 6));
      wordEls.forEach((w, i) => {
        w.style.opacity = `${0.22 + 0.78 * Math.min(Math.max((p * 1.04 - (i / wordEls.length) * 0.92) / 0.05, 0), 1)}`;
      });
    };

    const st = ScrollTrigger.create({
      trigger: sec,
      start: "top top",
      end: "+=240%",
      pin: true,
      scrub: 0.5,
      onUpdate: (self) => { p = self.progress; draw(); },
      onRefresh: () => { build(); draw(); },
    });
    document.fonts.ready.then(() => ScrollTrigger.refresh());
    return () => st.kill();
  });

  return (
    <section ref={root} id="story" className={s.story}>
      <svg ref={svg} className={s.thread} aria-hidden preserveAspectRatio="none">
        <path />
        <g />
        <circle className={s.tip} r="9" />
      </svg>
      <div className={s.text}>
        {LINES.map(([kind, t], i) => (
          <p key={i} className={kind === "big" ? s.big : s.lede}>{render(t, i)}</p>
        ))}
      </div>
    </section>
  );
}
