"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { allowsPopupAnalytics, popupHeadline, recordPopupStage, type PopupExperiment, type PopupMeasurement, type PopupVariant } from "@/lib/discount-popup";
import { X } from "lucide-react";
import { DiscountSignup } from "@/components/shared/DiscountSignup";
import { discountSignupCopy } from "@/lib/discount-signup";
import styles from "./DiscountOfferPopup.module.css";

const shownInSession = new Set<PopupExperiment>();
const popupCooldownMs = 7 * 24 * 60 * 60 * 1000;
const excludedPath = /\/(?:account|beheer|studentenkorting|kortingsbon|bestellen|nieuwsbrief|privacyverklaring)(?:\/|$)/;

function alreadyShown(experiment: PopupExperiment) {
  if (shownInSession.has(experiment)) return true;
  try {
    if (localStorage.getItem("sv-discounts-subscribed") === "1") return true;
    const timestamp = Number(localStorage.getItem(`sv-${experiment}-discount-shown-at`));
    return Number.isFinite(timestamp) && Date.now() - timestamp < popupCooldownMs;
  } catch { return false; }
}

function randomVariant(experiment: PopupExperiment): PopupVariant {
  const value = crypto.getRandomValues(new Uint8Array(1))[0] % (experiment === "sitewide" ? 3 : 2);
  return value === 0 ? "a" : value === 1 ? "b" : "c";
}

export function DiscountOfferPopup({ locale }: { locale: string }) {
  const pathname = usePathname() || `/${locale}`;
  if (excludedPath.test(pathname)) return null;
  const experiment = /^\/(nl|en|de)\/varlaks\/?$/.test(pathname) ? "varlaks" : "sitewide";
  return <OfferDialog key={pathname} locale={locale} experiment={experiment} />;
}

function OfferDialog({ locale, experiment }: { locale: string; experiment: PopupExperiment }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [variant, setVariant] = useState<PopupVariant>("a");
  const measurement = useRef<PopupMeasurement | null>(null);
  const headline = popupHeadline(experiment, locale, variant);
  const copy = discountSignupCopy(locale);

  function getMeasurement(): PopupMeasurement | null {
    if (!open || !allowsPopupAnalytics() || document.hidden || !dialog.current?.open) return null;
    return measurement.current ??= { consent: true, id: crypto.randomUUID(), variant };
  }

  useEffect(() => {
    const element = dialog.current;
    if (!element || alreadyShown(experiment)) return;
    let timer = 0;

    function schedule() {
      window.clearTimeout(timer);
      if (document.hidden || alreadyShown(experiment)) return;
      timer = window.setTimeout(() => {
        if (!element?.isConnected || document.hidden || alreadyShown(experiment)) return;
        const film = document.querySelector("#film iframe")?.getBoundingClientRect();
        if (document.fullscreenElement || document.querySelector('dialog[open], .cookie-choice-banner:focus-within, .cookie-choice-banner:hover, .cookie-choice-banner[data-customizing], .cookie-choice-banner[aria-busy="true"]') ||
            (film && film.bottom > 0 && film.top < innerHeight) ||
            document.activeElement?.matches("input, textarea, select, #film button")) {
          schedule();
          return;
        }
        setVariant(randomVariant(experiment));
        measurement.current = null;
        setOpen(true);
        shownInSession.add(experiment);
        try { localStorage.setItem(`sv-${experiment}-discount-shown-at`, String(Date.now())); } catch { /* Still once per page session. */ }
      }, 12000);
    }

    schedule();
    document.addEventListener("visibilitychange", schedule);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [experiment]);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);

  useEffect(() => {
    const element = dialog.current;
    if (!open || !element?.open) return;
    const recordShown = () => {
      if (!document.hidden && element.getBoundingClientRect().height > 0 && allowsPopupAnalytics()) {
        measurement.current ??= { consent: true, id: crypto.randomUUID(), variant };
        recordPopupStage(experiment, measurement.current, "shown");
      }
    };
    recordShown();
    document.addEventListener("visibilitychange", recordShown);
    window.addEventListener("storage", recordShown);
    window.addEventListener("sv-analytics-consent-change", recordShown);
    return () => {
      document.removeEventListener("visibilitychange", recordShown);
      window.removeEventListener("storage", recordShown);
      window.removeEventListener("sv-analytics-consent-change", recordShown);
    };
  }, [open, variant, experiment]);

  return <dialog ref={dialog} className={styles.offerDialog} aria-label={headline} onClose={() => setOpen(false)}>
    <div className={styles.offerImageFrame}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {open && <img className={styles.offerImage} src={experiment === "varlaks" ? "/images/varlaks/zalmfilet-1200.webp" : "/images/newsletter-signup-popup.webp"} alt={experiment === "varlaks" ? "VÅRLAKS" : copy.popupImageAlt} width={852} height={480} />}
      <button type="button" className={styles.offerClose} aria-label={copy.closeOffer} onClick={() => setOpen(false)}>
        <X size={22} aria-hidden="true" />
      </button>
    </div>
    <div className={styles.offerBody}>
      <DiscountSignup locale={locale} offer={{
        experiment,
        headline,
        intro: experiment === "varlaks" ? copy.offerIntro : undefined,
        getMeasurement,
      }} />
    </div>
  </dialog>;
}
