"use client";

import { useEffect, useRef, type ReactNode } from "react";
import styles from "./landing.module.css";

function demoCounter(figure: HTMLElement) {
  const saved = figure.querySelector<HTMLElement>("[data-saved]")!;
  const monthly = figure.querySelector<HTMLElement>("[data-monthly]")!;
  const percent = figure.querySelector<HTMLElement>("[data-percent]")!;
  const bar = figure.querySelector<HTMLElement>('[role="progressbar"]')!;
  const fill = bar.firstElementChild as HTMLElement;
  const money = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2 });
  const decimal = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });
  let frame = 0;
  let previous = 60;

  function render(t: number) {
    const value = Math.floor(600 * t) / 10;
    if (value === previous) return;
    previous = value;
    const amount = value * 120;
    saved.textContent = "R$ " + money.format(amount);
    monthly.textContent = "R$ " + money.format((12000 - amount) / 8);
    percent.textContent = decimal.format(value) + "%";
    bar.setAttribute("aria-valuenow", String(value));
    bar.setAttribute("aria-valuetext", percent.textContent);
    fill.style.transform = `scaleX(${value / 60})`;
  }

  return {
    start() {
      const start = performance.now();
      function tick(now: number) {
        const t = Math.min(1, Math.max(0, (now - start) / 1800));
        render(1 - (1 - t) ** 3);
        if (t < 1) frame = requestAnimationFrame(tick);
      }
      tick(start);
    },
    finish() {
      cancelAnimationFrame(frame);
      render(1);
    },
  };
}

export function LandingMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const page = root.current!;
    const plane = page.querySelector<SVGGElement>("[data-plane]");
    const figure = page.querySelector("figure");
    if (!plane || !figure || !("IntersectionObserver" in window)) return;

    const route = figure.querySelector<SVGPathElement>("#flight-route")!;
    const trail = figure.querySelector<SVGUseElement>("[data-trail]")!;
    const length = route.getTotalLength();
    const counter = demoCounter(figure);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const reveals = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.setAttribute("data-visible", "");
        if (entry.target.getAttribute("data-reveal") === "demo") counter.start();
        reveals.unobserve(entry.target);
      }
    });

    let frame = 0;
    let smooth = 0;
    let last = 0;
    const fly = (time: number) => {
      frame = 0;
      // A posição inicial da figura define o trecho de rolagem em que o avião aparece.
      const top = figure.getBoundingClientRect().top;
      const distance = Math.max(1, Math.min(innerHeight, top + scrollY));
      const t = Math.max(0, Math.min(1, 1 - top / distance));
      // A tangente orienta o avião na ponta do rastro.
      const elapsed = Math.max(1, Math.min(40, time - last));
      last = time;
      smooth += (t - smooth) * (1 - Math.exp(-elapsed / 155));
      if (Math.abs(t - smooth) < 0.0005) smooth = t;
      else schedule();
      const position = length * (0.36 + 0.64 * smooth);
      const point = route.getPointAtLength(position);
      const before = route.getPointAtLength(position - 5);
      const after = route.getPointAtLength(Math.min(length, position + 5));
      const angle = 45 + Math.atan2(after.y - before.y, after.x - before.x) * 180 / Math.PI;
      plane.setAttribute("transform", "translate(" + point.x + " " + point.y + ") rotate(" + angle + ")");
      trail.setAttribute("stroke-dasharray", position + " " + length);
    };

    function schedule() {
      if (!frame) frame = requestAnimationFrame(fly);
    }

    function stop() {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(frame);
      frame = 0;
    }

    const flight = new IntersectionObserver(([entry]) => {
      stop();
      if (!entry.isIntersecting || reduced.matches) return;
      window.addEventListener("scroll", schedule, { passive: true });
      window.addEventListener("resize", schedule);
      schedule();
    });

    const configure = () => {
      stop();
      flight.disconnect();
      reveals.disconnect();
      counter.finish();
      plane.setAttribute("transform", "translate(350 46) rotate(51)");
      trail.removeAttribute("stroke-dasharray");
      if (reduced.matches) return;
      flight.observe(figure);
      page.querySelectorAll("[data-reveal]:not([data-visible])").forEach(node => reveals.observe(node));
    };

    configure();
    reduced.addEventListener("change", configure);
    return () => {
      reveals.disconnect();
      flight.disconnect();
      counter.finish();
      reduced.removeEventListener("change", configure);
      stop();
    };
  }, []);

  return <div ref={root} className={styles.landing}>{children}</div>;
}
