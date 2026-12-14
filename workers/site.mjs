import site from "vinext/server/fetch-handler";
import { recordLanding } from "./landing.mjs";
export * from "vinext/server/fetch-handler";

const siteWorker = {
  ...site,
  async fetch(request, env, ctx) {
    const response = await site.fetch(request, env, ctx);
    if (env.SITE_PUBLIC === "launch-approved" && request.method === "GET" && request.url.includes("/nl/varlaks?")) {
      ctx.waitUntil(recordLanding(request, response, env.CAMPAIGN_TOTALS)
        .catch(() => console.warn("Campaign landing counter unavailable")));
    }
    return response;
  },
};

export default siteWorker;
