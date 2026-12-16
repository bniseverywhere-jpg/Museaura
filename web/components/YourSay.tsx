"use client";

import { useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGsap } from "./useGsap";
import s from "./sections.module.css";

const TOPICS = ["Texture", "Ingredients", "Routine", "Packaging", "Something else"];

export default function YourSay() {
  const root = useRef<HTMLElement>(null);
  const [topic, setTopic] = useState(TOPICS[0]);
  const [message, setMessage] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");

  useGsap(root, () => {
    gsap.registerPlugin(ScrollTrigger);
    const lines = gsap.utils.toArray<HTMLElement>(`.${s.sayHead} .${s.line}`);
    gsap.from(lines, { y: 50, opacity: 0, duration: 1, ease: "power3.out", stagger: 0.12, scrollTrigger: { trigger: root.current, start: "top 65%", toggleActions: "play none none reverse" } });
    gsap.from(`.${s.chip}, .${s.chipOn}`, { scale: 0.6, opacity: 0, duration: 0.7, stagger: 0.08, ease: "back.out(2.2)", scrollTrigger: { trigger: `.${s.chips}`, start: "top 90%", toggleActions: "play none none reverse" } });
    gsap.from(`.${s.sayForm}`, {
      opacity: 0,
      y: 40,
      duration: 1,
      ease: "power3.out",
      scrollTrigger: { trigger: `.${s.sayForm}`, start: "top 85%", toggleActions: "play none none reverse" },
    });
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    const r = await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic, message }),
    }).catch(() => null);
    setState(r?.ok ? "done" : "error");
  }

  return (
    <section ref={root} id="say" className={s.say}>
      <h2 className={`${s.bigHead} ${s.sayHead}`}>
        {["What should", "we get right?"].map((l) => (
          <span key={l} className={s.line}>
            <span>{l}</span>
          </span>
        ))}
      </h2>
      {state === "done" ? (
        <p className={s.thanks}>Thank you. We read every note.</p>
      ) : (
        <form className={s.sayForm} onSubmit={submit}>
          <div className={s.chips} role="group" aria-label="Topic">
            {TOPICS.map((t) => (
              <button type="button" key={t} aria-pressed={t === topic} className={t === topic ? s.chipOn : s.chip} onClick={() => setTopic(t)}>
                {t}
              </button>
            ))}
          </div>
          <textarea
            required
            minLength={3}
            maxLength={1000}
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Tell us what matters to you, or what you'd change."
            aria-label="Your message"
          />
          <button type="submit" className={s.send} disabled={state === "sending"}>
            {state === "sending" ? "Sending…" : "Send it"}
          </button>
          {state === "error" && <p className={s.err}>Something went wrong. Please try again.</p>}
        </form>
      )}
    </section>
  );
}
