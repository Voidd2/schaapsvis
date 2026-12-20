"use client";

import { createContext, useContext, useSyncExternalStore, type ReactNode } from "react";
import { useLocale } from "next-intl";
import { CalendarDays } from "lucide-react";
import { christmasWeek } from "@/lib/openingHours";
import { siteLanguage } from "@/lib/language";

const ChristmasWeek = createContext(false);
const current = () => christmasWeek(new Date());
function subscribe(refresh: () => void) {
  const timer = setInterval(refresh, 60_000);
  window.addEventListener("pageshow", refresh);
  document.addEventListener("visibilitychange", refresh);
  return () => {
    clearInterval(timer);
    window.removeEventListener("pageshow", refresh);
    document.removeEventListener("visibilitychange", refresh);
  };
}

export function ChristmasHours({ initial, children }: { initial: boolean; children: ReactNode }) {
  const active = useSyncExternalStore(subscribe, current, () => initial);
  return <ChristmasWeek.Provider value={active}>{children}</ChristmasWeek.Provider>;
}

export const useChristmasWeek = () => useContext(ChristmasWeek);

const notices = {
  nl: {
    dates: "Vrijdag 25 en zaterdag 26 december",
    message: "Onze winkel en alle marktkramen zijn gesloten.",
    pickup: "Op 25 en 26 december kunt u geen bestellingen afhalen.",
    short: "25 en 26 december gesloten op alle locaties.",
  },
  en: {
    dates: "Friday 25 and Saturday 26 December",
    message: "Our shop and all market stalls are closed.",
    pickup: "Orders cannot be collected on 25 or 26 December.",
    short: "All locations closed on 25 and 26 December.",
  },
  de: {
    dates: "Freitag, 25. und Samstag, 26. Dezember",
    message: "Unser Geschäft und alle Marktstände bleiben geschlossen.",
    pickup: "Am 25. und 26. Dezember ist keine Abholung möglich.",
    short: "Am 25. und 26. Dezember sind alle Standorte geschlossen.",
  },
};

export function ChristmasNotice({ variant = "banner" }: { variant?: "banner" | "short" | "pickup" }) {
  const text = notices[siteLanguage(useLocale())];
  if (!useChristmasWeek()) return null;
  if (variant !== "banner") return <p className="christmas-note"><strong>{text[variant]}</strong></p>;
  return <div className="christmas-hours" data-nosnippet="">
    <CalendarDays size={19} aria-hidden />
    <div><strong>{text.dates}</strong> <span>{text.message}</span></div>
  </div>;
}
