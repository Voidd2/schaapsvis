"use client";

import Image from "next/image";
import { Play } from "lucide-react";
import { useState } from "react";

const copy = {
  en: { label: "Watch the VÅRLAKS film", note: "Vimeo loads when you press play.", link: "Open film on Vimeo" },
  de: { label: "VÅRLAKS-Film ansehen", note: "Vimeo lädt erst beim Abspielen.", link: "Film auf Vimeo öffnen" },
  nl: { label: "Bekijk de film van VÅRLAKS", note: "Vimeo laadt pas als u op afspelen klikt.", link: "Open de film op Vimeo" },
};

export function VarlaksFilm({ locale, poster }: { locale: keyof typeof copy; poster: string }) {
  const [play, setPlay] = useState(false);
  const c = copy[locale];
  return <>
    <div className="supplier-film">
      {play ? <iframe src="https://player.vimeo.com/video/932791452?autoplay=1&dnt=1" title={c.label} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen /> :
        <button type="button" onClick={() => setPlay(true)}>
          <Image src={poster} width={1280} height={857} alt="" unoptimized />
          <span><Play size={24} fill="currentColor" aria-hidden /></span>
          <strong>{c.label}</strong>
        </button>}
    </div>
    <div><small>{c.note}</small><a href="https://vimeo.com/932791452" target="_blank" rel="noopener noreferrer">{c.link} ↗</a></div>
  </>;
}
