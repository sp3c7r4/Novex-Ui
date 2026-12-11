"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { type ReactNode, useRef } from "react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/* @info - All landing page motion, driven by data attributes so the page itself
   stays a server component:
   - data-hero: hero text, rises in one after another on load.
   - data-hero-window: the product window, slides up after the text, then
     drifts a little slower than the page while scrolling (desktop only).
   - data-line: a section's top rule, draws in from the left.
   - data-reveal: fades up once when it scrolls into view.
   - data-stagger: its children fade up in order once in view.
   Hero items start hidden in CSS (globals.css) so they never flash before
   this runs. Reduced motion skips every tween and just shows them. */
export function LandingMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(
        {
          motion: "(prefers-reduced-motion: no-preference)",
          desktop:
            "(min-width: 768px) and (prefers-reduced-motion: no-preference)",
        },
        (ctx) => {
          const { motion, desktop } = ctx.conditions ?? {};
          if (!motion) {
            gsap.set("[data-hero], [data-hero-window]", { autoAlpha: 1 });
            return;
          }

          gsap
            .timeline({ defaults: { ease: "power3.out" } })
            .fromTo(
              "[data-hero]",
              { y: 28, autoAlpha: 0 },
              { y: 0, autoAlpha: 1, duration: 0.9, stagger: 0.09 },
            )
            .fromTo(
              "[data-hero-window]",
              { y: 90, autoAlpha: 0 },
              { y: 0, autoAlpha: 1, duration: 1.3 },
              "-=0.55",
            );

          if (desktop) {
            gsap.to("[data-hero-window] > *", {
              y: 70,
              ease: "none",
              scrollTrigger: {
                trigger: "[data-hero-window]",
                start: "top 40%",
                end: "bottom top",
                scrub: true,
              },
            });
          }

          for (const el of gsap.utils.toArray<HTMLElement>("[data-line]")) {
            gsap.from(el, {
              scaleX: 0,
              transformOrigin: "left center",
              duration: 1.1,
              ease: "power2.inOut",
              scrollTrigger: { trigger: el, start: "top 88%", once: true },
            });
          }

          for (const el of gsap.utils.toArray<HTMLElement>("[data-reveal]")) {
            gsap.from(el, {
              y: 36,
              autoAlpha: 0,
              duration: 0.9,
              ease: "power3.out",
              scrollTrigger: { trigger: el, start: "top 85%", once: true },
            });
          }

          for (const el of gsap.utils.toArray<HTMLElement>("[data-stagger]")) {
            gsap.from(el.children, {
              y: 48,
              autoAlpha: 0,
              duration: 0.9,
              ease: "power3.out",
              stagger: 0.12,
              scrollTrigger: { trigger: el, start: "top 82%", once: true },
            });
          }
        },
      );
    },
    { scope: root },
  );

  return (
    <div ref={root} data-landing-motion="">
      {children}
    </div>
  );
}
