"use client";

import { useEffect, type RefObject } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

// Runs `setup` inside a gsap context scoped to `scope`; everything is reverted on unmount.
export function useGsap(scope: RefObject<HTMLElement | null>, setup: () => void) {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();
    // Reduced motion: leave everything in its final, readable state.
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const ctx = gsap.context(setup, scope.current ?? undefined);
      return () => ctx.revert();
    });
    return () => mm.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
