"use client";

import { useEffect } from "react";

type ParallaxItem = {
  el: HTMLElement;
  speed: number;
  top: number;
  height: number;
};

export function LandingFx() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".landing");
    if (!root) return;

    const revealEls = Array.from(root.querySelectorAll<HTMLElement>("[data-reveal]"));
    const parallaxEls = Array.from(root.querySelectorAll<HTMLElement>("[data-speed]"));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    root.classList.add("fx-ready");

    if (reduce || !("IntersectionObserver" in window)) {
      revealEls.forEach((el) => el.classList.add("is-in"));
      return () => root.classList.remove("fx-ready");
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            observer.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    revealEls.forEach((el) => observer.observe(el));

    let items: ParallaxItem[] = [];
    let frame = 0;

    const measure = () => {
      items = parallaxEls.map((el) => {
        const rect = el.getBoundingClientRect();
        const current = parseFloat(el.style.getPropertyValue("--py")) || 0;
        return {
          el,
          speed: Number(el.dataset.speed ?? "0.08"),
          top: rect.top + window.scrollY - current,
          height: rect.height,
        };
      });
    };

    const update = () => {
      frame = 0;
      const vh = window.innerHeight;
      for (const item of items) {
        const center = item.top + item.height / 2 - window.scrollY - vh / 2;
        const y = Math.max(-18, Math.min(18, center * item.speed));
        item.el.style.setProperty("--py", `${y.toFixed(1)}px`);
      }
    };

    const requestUpdate = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    const onResize = () => {
      measure();
      requestUpdate();
    };

    measure();
    update();
    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", onResize);

    return () => {
      observer.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", requestUpdate);
      window.removeEventListener("resize", onResize);
      root.classList.remove("fx-ready");
    };
  }, []);

  return null;
}
