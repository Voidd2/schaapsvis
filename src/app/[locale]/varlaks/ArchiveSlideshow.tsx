"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import s from "./campaign.module.css";

type Props = {
  label: string;
  controls: Record<"prev" | "next" | "play" | "pause", string>;
  children: ReactNode[];
};

export function ArchiveSlideshow({ label, controls, children }: Props) {
  const frame = useRef<HTMLElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(false);
  const [playing, setPlaying] = useState(false);
  const count = children.length;

  useEffect(() => {
    const node = frame.current;
    if (!node || !("IntersectionObserver" in window)) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.intersectionRatio >= 0.35);
    }, { threshold: 0.35 });
    observer.observe(node);
    const sync = () => setPlaying(!motion.matches);
    sync();
    motion.addEventListener("change", sync);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", sync);
    };
  }, []);

  useEffect(() => {
    if (!playing || !visible) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setIndex(i => (i + 1) % count);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [count, playing, visible]);

  function move(step: number) {
    setPlaying(false);
    setIndex(i => (i + count + step) % count);
  }

  return <figure ref={frame} aria-label={label} onKeyDown={e => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      move(e.key === "ArrowRight" ? 1 : -1);
    }
  }}>
    <div className={s.slides} onTouchStart={e => {
      const touch = e.touches[0];
      start.current = e.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null;
    }} onTouchEnd={e => {
      if (!start.current) return;
      const dx = e.changedTouches[0].clientX - start.current.x;
      const dy = e.changedTouches[0].clientY - start.current.y;
      start.current = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) move(dx < 0 ? 1 : -1);
    }}>
      {children.map((child, i) => <div key={i} aria-hidden={i !== index}>{child}</div>)}
    </div>
    <figcaption>
      <strong>{label}</strong>
      <div className={s.slideControls}>
        <button type="button" aria-label={controls.prev} onClick={() => move(-1)}><ChevronLeft size={20} /></button>
        <span aria-live={playing ? "off" : "polite"}>{index+1} / {count}</span>
        <button type="button" aria-label={controls.next} onClick={() => move(1)}><ChevronRight size={20} /></button>
        <button type="button" aria-label={playing ? controls.pause : controls.play} onClick={() => setPlaying(!playing)}>
          {playing ? <Pause size={17} /> : <Play size={17} />}
        </button>
      </div>
    </figcaption>
  </figure>;
}
