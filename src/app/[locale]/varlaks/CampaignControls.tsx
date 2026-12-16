"use client";

import { MapPin } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { analyticsConsentEvent, analyticsConsentKey } from "@/lib/journey-shared.mjs";
import { campaignVisit, recordFilmOrScroll } from "@/lib/visitor-journey.mjs";
import s from "./campaign.module.css";

function consent() {
  try { return localStorage.getItem(analyticsConsentKey) === "accepted"; }
  catch { return false; }
}

function trackCampaign(root: HTMLElement, seen: Set<string>) {
  const path = location.pathname;
  function count(metric: string, once = true) {
    if ((once && seen.has(metric)) || !consent()) return;
    if (once) seen.add(metric);
    if(metric.startsWith("scroll-") || metric==="video-start") recordFilmOrScroll(metric);
    void fetch("/api/members/analytics", {
      method:"POST", referrerPolicy:"origin", headers:{"Content-Type":"application/json"}, credentials:"same-origin", keepalive:true,
      body:JSON.stringify({consent:true,event:"varlaks",path,audience:campaignVisit() ? "facebook" : "other",metric}),
    }).catch(()=>undefined);
  }

  function scroll() {
    if (!consent() || document.visibilityState !== "visible") return;
    const rect = root.getBoundingClientRect();
    if (!rect.height) return;
    // Depth describes the furthest edge in view, not evidence that a
    // skipped block was read. The landmark observer measures that separately.
    const depth = (window.innerHeight - rect.top + 1) / rect.height;
    for (const n of [25,50,75,90,100]) if (depth >= n/100) count("scroll-"+n);
  }
  function click(event: MouseEvent) {
    const link = event.target instanceof Element ? event.target.closest("a") : null;
    if (!link || !consent()) return;
    if (link.protocol === "tel:") count("phone",false);
    else if (link.hostname === "wa.me") count("whatsapp",false);
    else if (link.dataset.varlaks) count(link.dataset.varlaks,false);
    else if (link.hash === "#locaties" || link.pathname.endsWith("/bezoek-ons")) count("locations",false);
  }

  // Subscribe to the actual embedded player. Count played ranges, not seek positions.
  const origin = "https://player.vimeo.com";
  const frame = () => root.querySelector<HTMLIFrameElement>("#film iframe")?.contentWindow;
  let ended = false, duration = 0, lastSample = -1, baseline = 0, resetBaseline = false;
  function message(event: MessageEvent) {
    if (event.origin !== origin || event.source !== frame() || !consent() || document.visibilityState !== "visible") return;
    let data = event.data;
    if (typeof data === "string") {
      try { data = JSON.parse(data); } catch { return; }
    }
    const player = frame();
    if (!player || !data) return;
    if (data.event === "ready" || data.method === "ping") {
      for (const value of ["playing","timeupdate","ended"]) player.postMessage({method:"addEventListener",value},origin);
      if (resetBaseline) player.postMessage({method:"getPlayed"},origin);
    }
    if (data.event === "playing") count("video-start");
    if (data.event === "timeupdate" || data.event === "ended") {
      if (data.data?.duration > 0) duration = data.data.duration;
      const second = Math.floor(data.data?.seconds);
      if (data.event === "timeupdate" && second === lastSample) return;
      lastSample = second;
      ended = data.event === "ended";
      recordFilmOrScroll("watching");
      player.postMessage({method:"getPlayed"},origin);
    }
    if (data.method === "getPlayed" && Array.isArray(data.value)) {
      let seconds = 0;
      for (const range of data.value) if (Array.isArray(range)) seconds += range[1] - range[0];
      if (resetBaseline) {
        baseline = seconds;
        resetBaseline = false;
        return;
      }
      if (!duration) return;
      seconds -= baseline;
      if (seconds > 0) count("video-start");
      if (ended && seconds >= duration*0.95) recordFilmOrScroll("video-finish");
      for (const n of [25,50,75,95]) if (seconds >= duration*n/100) count("video-"+n);
    }
  }
  // Jump links can skip entire blocks. Measure the actual heading or button.
  const targets = new Map<Element,string>();
  for (const [name,selector] of Object.entries({
    facts:"#ontdek h2", film:"#varlaks-film-heading", quality:"[data-quality] h2",
    technology:"#onder-water h2", locations:"#varlaks-locations-title",
    order:'#contact-zalm a[href^="https://wa.me/"]', faq:"#varlaks-questions", certificates:"#certificaten summary",
  })) {
    const element = root.querySelector(selector);
    if (element) targets.set(element,name);
  }
  const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(entries=>{
    if (!consent() || document.visibilityState !== "visible") return;
    for (const entry of entries) {
      const key = targets.get(entry.target);
      if (key && entry.intersectionRatio>=0.5 && entry.target.isConnected) recordFilmOrScroll(key);
    }
  },{threshold:0.5});
  // Both the footer and the asynchronously mounted offer can contain this field.
  const refreshForms = () => {
    if (!observer || !consent() || document.visibilityState !== "visible") return;
    for (const [el,key] of targets) if (key==="emailForm" && !el.isConnected) {
      observer.unobserve(el); targets.delete(el);
    }
    for (const field of document.querySelectorAll('form[data-newsletter-form] input[type="email"][name="email"]')) {
      if (!targets.has(field)) { targets.set(field,"emailForm"); observer.observe(field); }
    }
  };
  const forms = new MutationObserver(refreshForms);
  const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(scroll);
  const observeSections = () => {
    observer?.disconnect();
    if (!consent() || document.visibilityState !== "visible") return;
    if (observer) recordFilmOrScroll("reachV2");
    refreshForms();
    for (const target of targets.keys()) observer?.observe(target);
    scroll();
  };
  let active = false;
  function sync() {
    if (!consent()) { active = false; observer?.disconnect(); forms.disconnect(); resize?.disconnect(); seen.clear(); ended=false; return; }
    if (active) return;
    active = true;
    count("view");
    forms.observe(document.body,{childList:true,subtree:true});
    resize?.observe(root);
    resetBaseline = Boolean(frame());
    frame()?.postMessage({method:"ping"},origin);
    observeSections();
  }
  document.addEventListener("visibilitychange",observeSections);
  window.addEventListener("message",message);
  window.addEventListener("scroll",scroll,{passive:true});
  window.addEventListener("resize",scroll);
  window.addEventListener(analyticsConsentEvent,sync);
  window.addEventListener("storage",sync);
  document.addEventListener("click",click,true);
  sync();
  return ()=>{
    observer?.disconnect();
    document.removeEventListener("visibilitychange",observeSections);
    window.removeEventListener("message",message);
    window.removeEventListener("scroll",scroll);
    window.removeEventListener("resize",scroll);
    forms.disconnect(); resize?.disconnect();
    window.removeEventListener(analyticsConsentEvent,sync);
    window.removeEventListener("storage",sync);
    document.removeEventListener("click",click,true);
  };
}

export function CampaignControls({label}: {label:string}) {
  const [visible,setVisible] = useState(false);
  const seen = useRef(new Set<string>());
  useEffect(()=>{
    const root = document.getElementById("varlaks")!;
    const start = document.getElementById("ontdek")!;
    const locations = document.getElementById("locaties")!;
    const documents = document.querySelector<HTMLDetailsElement>("#certificaten")!;
    function update(){
      setVisible(start.getBoundingClientRect().top < 170 && locations.getBoundingClientRect().top > innerHeight);
    }
    function openSources(){
      if (location.hash === "#certificaten") {
        documents.open = true;
        documents.scrollIntoView({block:"start"});
      }
    }
    // A repeat click on an unchanged hash does not fire hashchange.
    const proofLink = root.querySelector('a[href="#certificaten"]');
    function expand(){ documents.open = true; }
    proofLink?.addEventListener("click",expand);
    openSources();
    update();
    window.addEventListener("hashchange",openSources);
    window.addEventListener("scroll",update,{passive:true});
    window.addEventListener("resize",update);
    const stop = trackCampaign(root,seen.current);
    return ()=>{
      stop();
      proofLink?.removeEventListener("click",expand);
      window.removeEventListener("hashchange",openSources);
      window.removeEventListener("scroll",update);
      window.removeEventListener("resize",update);
    };
  },[]);
  return visible ? <a href="#locaties" className={s.sticky}><MapPin size={18} aria-hidden />{label}</a> : null;
}
