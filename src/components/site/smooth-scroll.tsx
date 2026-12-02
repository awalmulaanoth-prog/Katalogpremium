"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Lenis (satu instance) disinkronkan dengan ticker GSAP / ScrollTrigger. */
export function SmoothScroll() {
  useEffect(() => {
    if (reduced()) return;
    const lenis = new Lenis({ lerp: 0.1 });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);
  return null;
}

/** Animasi scroll: [data-reveal] (opsional data-stagger untuk anak-anaknya) dan [data-parallax]. */
export function ScrollEffects() {
  const pathname = usePathname();
  useEffect(() => {
    if (reduced()) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
        const targets = el.hasAttribute("data-stagger") ? Array.from(el.children) : [el];
        gsap.fromTo(
          targets,
          { opacity: 0, y: 28 },
          { opacity: 1, y: 0, duration: 0.7, ease: "power3.out", stagger: 0.08, scrollTrigger: { trigger: el, start: "top 90%", once: true } },
        );
      });
      gsap.utils.toArray<HTMLElement>("[data-parallax]").forEach((el) => {
        const speed = Number(el.dataset.parallax) || 0.3;
        gsap.to(el, { y: -160 * speed, ease: "none", scrollTrigger: { trigger: document.body, start: "top top", end: "+=1200", scrub: true } });
      });
    });
    return () => ctx.revert();
  }, [pathname]);
  return null;
}
