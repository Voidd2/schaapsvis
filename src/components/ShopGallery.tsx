"use client";

import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";
import Image from "next/image";
import { useRef, useState, type TouchEvent } from "react";
import type { SiteLanguage } from "@/lib/language";
import s from "./ShopGallery.module.css";

const controls = {
  nl: ["Foto’s van de viswinkel", "Vergroot foto", "Vorige foto", "Volgende foto", "Sluiten"],
  en: ["Shop photos", "Enlarge photo", "Previous photo", "Next photo", "Close"],
  de: ["Fotos aus dem Geschäft", "Foto vergrößern", "Vorheriges Foto", "Nächstes Foto", "Schließen"],
};

type Photo = { src: string; caption: string; alt: string; width: number; height: number; thumb: string };

export function ShopGallery({ photos, lang }: { photos: Photo[]; lang: SiteLanguage }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [index, setIndex] = useState(0);
  const [label, open, previous, next, close] = controls[lang];
  const photo = photos[index];
  const count = (index + 1) + " / " + photos.length;
  function move(direction: number) {
    setIndex(i => (i + direction + photos.length) % photos.length);
  }

  const swipe = {
    onTouchStart(e: TouchEvent) {
      const point = e.touches[0];
      touch.current = e.touches.length === 1 ? { x: point.clientX, y: point.clientY } : null;
    },
    onTouchCancel() { touch.current = null; },
    onTouchEnd(e: TouchEvent) {
      if (!touch.current) return;
      const dx = e.changedTouches[0].clientX - touch.current.x;
      const dy = e.changedTouches[0].clientY - touch.current.y;
      touch.current = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) move(dx < 0 ? 1 : -1);
    },
  };

  return <section aria-label={label} onKeyDown={e => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      move(e.key === "ArrowLeft" ? -1 : 1);
    }
  }}>
    <div className={s.frame}>
      <button type="button" className={s.zoom} aria-haspopup="dialog"
        aria-label={open + " · " + photo.caption} onClick={() => dialog.current?.showModal()} {...swipe}>
        <Image key={photo.src} src={photo.src} alt={photo.alt} width={photo.width} height={photo.height}
          className={photo.height > photo.width ? s.portrait : undefined}
          unoptimized loading="eager" fetchPriority="high" />
        <span className={s.expand}><Maximize2 size={18} aria-hidden /></span>
      </button>
      <button type="button" className={s.prev} aria-label={previous} onClick={() => move(-1)}><ChevronLeft aria-hidden /></button>
      <button type="button" className={s.next} aria-label={next} onClick={() => move(1)}><ChevronRight aria-hidden /></button>
    </div>
    <div className={s.caption} aria-live="polite" aria-atomic="true">
      <span>{photo.caption}</span><span className="shrink-0 tabular-nums">{count}</span>
    </div>
    <div className={s.strip}>
      {photos.map((item, i) => <button key={item.src} type="button" aria-pressed={i === index}
        aria-label={(i + 1) + " · " + item.caption} onClick={() => setIndex(i)}>
        <Image src={item.thumb} alt="" width={220} height={Math.round(220 * item.height / item.width)} unoptimized />
      </button>)}
    </div>
    <dialog ref={dialog} className={s.viewer} aria-labelledby="archive-caption"
      onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
      <div className={s.tools}>
        <button type="button" className={s.close} aria-label={close} onClick={() => dialog.current?.close()}><X aria-hidden /></button>
        <button type="button" aria-label={previous} onClick={() => move(-1)}><ChevronLeft aria-hidden /></button>
        <span className="tabular-nums text-sm">{count}</span>
        <button type="button" aria-label={next} onClick={() => move(1)}><ChevronRight aria-hidden /></button>
      </div>
      <figure {...swipe}>
        <Image src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} unoptimized />
        <figcaption id="archive-caption" aria-live="polite">{photo.caption}</figcaption>
      </figure>
    </dialog>
  </section>;
}
