// The depth matches the bottom of the viewport in CampaignControls. This
// trigger only opens the offer locally and never records scroll activity.
export function scheduleDiscountOffer(varlaks, eligible, show) {
  let timer;
  let due = false;
  let done = false;

  function attempt() {
    window.clearTimeout(timer);
    if (done || document.hidden || !eligible()) return;
    due = true;
    const film = document.querySelector("#film iframe")?.getBoundingClientRect();
    const banner = varlaks ? ".cookie-choice-banner" :
      '.cookie-choice-banner:focus-within, .cookie-choice-banner:hover, .cookie-choice-banner[data-customizing], .cookie-choice-banner[aria-busy="true"]';
    if (document.fullscreenElement || document.querySelector("dialog[open], " + banner) ||
        (film && film.bottom > 0 && film.top < window.innerHeight) ||
        document.activeElement?.matches("input, textarea, select, #film button")) {
      timer = window.setTimeout(attempt, varlaks ? 750 : 12000);
      return;
    }
    done = true;
    stop();
    show();
  }

  function scroll() {
    if (due || document.hidden) return;
    const rect = document.getElementById("varlaks")?.getBoundingClientRect();
    if (rect?.height && window.innerHeight - rect.top + 1 >= rect.height / 4) attempt();
  }

  function schedule() {
    window.clearTimeout(timer);
    if (!document.hidden && !done) timer = window.setTimeout(attempt, varlaks ? (due ? 750 : 6000) : 12000);
  }
  function stop() {
    window.clearTimeout(timer);
    document.removeEventListener("visibilitychange", schedule);
    if (varlaks) window.removeEventListener("scroll", scroll);
  }
  schedule();
  document.addEventListener("visibilitychange", schedule);
  if (varlaks) window.addEventListener("scroll", scroll, {passive:true});
  return stop;
}
