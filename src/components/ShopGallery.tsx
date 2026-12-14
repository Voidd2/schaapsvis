"use client";

import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";
import Image from "next/image";
import { useRef, useState, type ReactNode } from "react";
import type { SiteLanguage } from "@/lib/language";
import s from "./ShopGallery.module.css";

const controls = {
  nl: ["Vergroot foto", "Vorige foto", "Volgende foto", "Sluiten"],
  en: ["Enlarge photo", "Previous photo", "Next photo", "Close"],
  de: ["Foto vergrößern", "Vorheriges Foto", "Nächstes Foto", "Schließen"],
};

type Photo = { src: string; caption: string; alt: string; width: number; height: number; thumbnail: ReactNode };

export function ShopGallery({ photos, lang }: { photos: Photo[]; lang: SiteLanguage }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [index, setIndex] = useState<number | null>(null);
  const [open, previous, next, close] = controls[lang];
  function move(direction: number) {
    setIndex(i => i === null ? null : (i + direction + photos.length) % photos.length);
  }

  return <>
    <ul className="grid gap-7 md:grid-cols-3 md:gap-5 lg:gap-8">
      {photos.map((photo, i) => <li key={photo.src}>
        <button type="button" className={s.card} aria-haspopup="dialog"
          aria-label={open + " · " + photo.caption}
          onClick={() => { setIndex(i); dialog.current?.showModal(); }}>
          <span className={s.frame}>
            {photo.thumbnail}
            <span className={s.expand}><Maximize2 size={17} aria-hidden /></span>
          </span>
          <span className="block mt-3 leading-snug">{photo.caption}</span>
        </button>
      </li>)}
    </ul>
    <dialog ref={dialog} className={s.viewer} aria-labelledby="archive-caption"
      onClose={() => { setIndex(null); touch.current = null; }}
      onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}
      onKeyDown={e => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          move(e.key === "ArrowLeft" ? -1 : 1);
        }
      }}>
      <div className={s.tools}>
        <button type="button" className={s.close} aria-label={close} onClick={() => dialog.current?.close()}><X aria-hidden /></button>
        <button type="button" aria-label={previous} onClick={() => move(-1)}><ChevronLeft aria-hidden /></button>
        <span className="tabular-nums text-sm">{index === null ? 0 : index + 1} / {photos.length}</span>
        <button type="button" aria-label={next} onClick={() => move(1)}><ChevronRight aria-hidden /></button>
      </div>
      {index !== null && <figure
        onTouchStart={e => {
          const point = e.touches[0];
          touch.current = e.touches.length === 1 ? { x: point.clientX, y: point.clientY } : null;
        }}
        onTouchCancel={() => { touch.current = null; }}
        onTouchEnd={e => {
          if (!touch.current) return;
          const dx = e.changedTouches[0].clientX - touch.current.x;
          const dy = e.changedTouches[0].clientY - touch.current.y;
          touch.current = null;
          if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) move(dx < 0 ? 1 : -1);
        }}>
        <Image src={photos[index].src} alt={photos[index].alt} width={photos[index].width}
          height={photos[index].height} unoptimized loading="eager" />
        <figcaption id="archive-caption" aria-live="polite">{photos[index].caption}</figcaption>
      </figure>}
    </dialog>
  </>;
}
