"use client";

import { useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGsap } from "./useGsap";
import s from "./sections.module.css";

export default function EarlyAccess() {
  const root = useRef<HTMLElement>(null);
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");

  useGsap(root, () => {
    gsap.registerPlugin(ScrollTrigger);
    gsap.from(`.${s.joinHead} .${s.line} > span`, {
      yPercent: 110,
      duration: 1.2,
      ease: "power4.out",
      stagger: 0.12,
      scrollTrigger: { trigger: root.current, start: "top 55%", toggleActions: "play none none reverse" },
    });
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    const r = await fetch("/api/early-access", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    }).catch(() => null);
    setState(r?.ok ? "done" : "error");
  }

  return (
    <section ref={root} id="join" className={s.join}>
      <h2 className={`${s.joinHead}`}>
        {["Be first", "to know."].map((l) => (
          <span key={l} className={s.line}>
            <span>{l}</span>
          </span>
        ))}
      </h2>
      {state === "done" ? (
        <p className={s.thanksLight}>You’re on the list. We’ll write when it’s ready.</p>
      ) : (
        <form className={s.joinForm} onSubmit={submit}>
          <input
            type="email"
            required
            maxLength={200}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Your email"
            aria-label="Email address"
          />
          <button type="submit" disabled={state === "sending"}>
            {state === "sending" ? "Joining…" : "Join the list"}
          </button>
        </form>
      )}
      <p className={s.fine}>One note from us when early access opens, and nothing else. No spam, and you can leave whenever you like.</p>
      {state === "error" && <p className={s.errLight}>Please check your email and try again.</p>}
      <footer className={s.footer}>
        <span className={s.fLogo}>MUSEAURA</span>
        <span>Truth over trends</span>
        <a href="mailto:hello@museaura.in">hello@museaura.in</a>
        <a href="mailto:nancy@museaura.in">nancy@museaura.in</a>
        <span className={s.fRight}>© 2026 MuseAura</span>
      </footer>
    </section>
  );
}
