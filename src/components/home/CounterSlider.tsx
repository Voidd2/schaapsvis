"use client";

import { Children, useEffect, useRef, useState, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";

const labels = {
  nl: ["In de winkel en op de markt", "Pauzeren", "Afspelen", "Foto"],
  en: ["In the shop and at the market", "Pause", "Play", "Photo"],
  de: ["Im Laden und auf dem Markt", "Pausieren", "Abspielen", "Foto"],
};

export function CounterSlider({ locale, children }: { locale: string; children: ReactNode }) {
  const [title, pause, play, photo] = labels[locale === "en" || locale === "de" ? locale : "nl"];
  const slides = Children.toArray(children);
  const count = slides.length;
  const [current, setCurrent] = useState(0);
  const [running, setRunning] = useState(false);
  const [visible, setVisible] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => setRunning(!motion.matches);
    updateMotion();
    motion.addEventListener("change", updateMotion);
    let inView = false;
    const updateVisibility = () => setVisible(inView && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      updateVisibility();
    });
    observer.observe(frame.current!);
    document.addEventListener("visibilitychange", updateVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", updateVisibility);
      motion.removeEventListener("change", updateMotion);
    };
  }, []);

  useEffect(() => {
    if (!running || !visible) return;
    const timer = window.setInterval(() => setCurrent(i => (i + 1) % count), 5000);
    return () => window.clearInterval(timer);
  }, [running, visible, count]);

  function choose(index: number) {
    setRunning(false);
    setCurrent((index + count) % count);
  }

  return (
    <div className="fish-vitrine" role="group" aria-label={title}>
      <div className="fish-photo" ref={frame}
        onTouchStart={({ touches }) => {
          start.current = touches.length === 1 ? { x: touches[0].clientX, y: touches[0].clientY } : null;
        }}
        onTouchEnd={({ changedTouches }) => {
          if (!start.current) return;
          const dx = changedTouches[0].clientX - start.current.x;
          const dy = changedTouches[0].clientY - start.current.y;
          start.current = null;
          if (Math.abs(dx) > Math.max(45, Math.abs(dy))) choose(current + (dx < 0 ? 1 : -1));
        }}>
        {slides.map((slide, i) => <div key={i} className="fish-slide" aria-hidden={i !== current}>{slide}</div>)}
        <div className="fish-controls">
          <button type="button" aria-label={running ? pause : play} onClick={() => setRunning(!running)}>
            {running ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}
          </button>
          {slides.map((_, i) => (
            <button type="button" key={i} aria-label={photo + " " + (i + 1)} aria-current={i === current}
              onClick={() => choose(i)} />
          ))}
        </div>
      </div>
    </div>
  );
}
