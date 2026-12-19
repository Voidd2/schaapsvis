// Opt-in only. Intercept every members request (including sendBeacon) and run
// the real Worker on the test database, also when testing the public HTML.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {mkdir} from "node:fs/promises";
import {resolve} from "node:path";

export async function checkCampaignBrowser({call, sessionCookie, sqlite}) {
  const {chromium}=createRequire(import.meta.url)("playwright");
  const origin=process.env.CAMPAIGN_BROWSER_ORIGIN;
  assert.match(origin,/^http:\/\/127\.0\.0\.1:\d+$|^https:\/\/schaapsvishandel\.nl$/);
  const output=resolve(process.env.CAMPAIGN_SCREENSHOTS || "../design-preview/varlaks-campagne");
  await mkdir(output,{recursive:true});
  const browser=await chromium.launch({channel:"chrome"});
  const errors=[];
  const originalPopup=sqlite.prepare("SELECT COALESCE(MAX(rowid),0) AS id FROM varlaks_popup_v1").get().id;
  const codes=["05","10","13","14","08_09_04","11_03_01","02_07_06"];
  const url=code=>origin+"/nl/varlaks?utm_source=facebook&utm_medium=paid_social&utm_campaign=varlaks_leiden_202612&utm_content=svz_"+code;
  async function setup(index, width, consent="accepted"){
    const p=await browser.newPage({viewport:{width,height:index===8?1440:960},serviceWorkers:"block",reducedMotion:"reduce"});
    p.setDefaultTimeout(20000);
    const visits=[];
    p.on("pageerror",e=>errors.push(String(e)));
    await p.addInitScript(choice=>{
      localStorage.setItem("sv-analytics-consent-v2",choice);
      localStorage.setItem("sv-meta-events-v2","declined");
      localStorage.setItem("sv-discounts-subscribed","1");
    },consent);
    if(index===0)await p.addInitScript(()=>{
      localStorage.removeItem("sv-discounts-subscribed");
      const schedule=window.setTimeout.bind(window);
      window.setTimeout=(fn,ms,...args)=>schedule(fn,ms===6000?1800:ms,...args);
    });
    await p.context().route("**/*",async route=>{
      const req=route.request(),u=new URL(req.url());
      if(u.hostname==="player.vimeo.com") return route.fulfill({contentType:"text/html",body:`<script>
        const post=v=>parent.postMessage(v,"${origin}");
        addEventListener("message",e=>{
          if(e.data.method==="addEventListener" && e.data.value==="playing") {
            post({event:"playing"});
            post({event:"ended",data:{duration:100,seconds:100}});
          }
          if(e.data.method==="getPlayed")post({method:"getPlayed",value:${index%2?"[[0,10],[98,100]]":"[[0,100]]"}});
        });post({event:"ready"});
      </script>`});
      if(u.origin!==origin) return route.abort();
      if(!u.pathname.startsWith("/api/")) return route.continue();
      try{
        const body=req.postData()?req.postDataJSON():undefined;
        const admin=u.pathname==="/api/members/admin/analytics";
        if(u.pathname==="/api/members/analytics/visits") visits.push(body);
        const resp=await call(u.pathname+u.search,{method:req.method(),body,
          cookie:admin?sessionCookie:"",headers:admin?{}:{"CF-Connecting-IP":"192.0.2."+(100+index)}});
        const text=await resp.text();
        if(resp.status>=400 && !u.pathname.endsWith("/me")) errors.push(u.pathname+" "+resp.status);
        return route.fulfill({status:resp.status,body:text,contentType:"application/json"});
      }catch(e){errors.push(String(e));return route.abort();}
    });
    return {p,visits};
  }
  try{
    const no=await setup(9,390,"declined");
    await no.p.goto(url("05"));await no.p.waitForTimeout(500);
    assert.equal(no.visits.length,0);
    assert.equal(await no.p.evaluate(()=>sessionStorage.getItem("sv-journey-tab-v1")),null);
    await no.p.close();
    for(const [i,code] of codes.entries()){
      const {p,visits}=await setup(i,i%2?1440:390);
      await p.goto(url(code),{waitUntil:"load"});
      await p.waitForFunction(()=>!!sessionStorage.getItem("sv-journey-tab-v1"));
      // Advance the visit clock in short active increments without waiting minutes.
      await p.evaluate(seconds=>{
        const realNow=Date.now;
        let offset=0;
        Date.now=()=>realNow()+offset;
        for(let left=seconds;left>0;left-=10){
          offset+=Math.min(left,10)*1000;
          window.dispatchEvent(new Event("keydown"));
        }
      },[52,9,23,71,87,16,43][i]);
      await p.locator("#film button").click();
      await p.waitForFunction(()=>JSON.parse(sessionStorage.getItem("sv-journey-tab-v1")).played);
      await p.evaluate(()=>{
        const trap=e=>{if(e.target.closest("a")){e.preventDefault();e.stopPropagation()}};
        document.addEventListener("click",trap,true);
        for (const selector of ['a[href="#locaties"]','a[data-varlaks^="route-"]','a[href^="https://wa.me/"]','a[href^="tel:"]']){
          const a=document.querySelector("#varlaks "+selector);
          if(!a)throw Error(selector);
          a.click();
        }
        document.removeEventListener("click",trap,true);
        scrollTo({top:document.body.scrollHeight,behavior:"instant"});
      });
      await p.waitForFunction(()=>JSON.parse(sessionStorage.getItem("sv-journey-tab-v1")).depth===100);
      if(i!==0)await p.goto(origin+(i%2?"/nl/nieuwsbrief":"/nl/contact"),{waitUntil:"load"});
      if(i)await p.waitForFunction(()=>JSON.parse(sessionStorage.getItem("sv-journey-tab-v1"))?.lastPage===location.pathname);
      const form=p.locator(i===0?'dialog[open] form[data-newsletter-form="varlaks"]':i%2?'form[data-newsletter-form="newsletter-landing"]':'form[data-newsletter-form="footer"]').first();
      await form.evaluate(el=>{const panel=el.closest("details");if(panel)panel.open=true});
      await form.locator('input[type=email]').click();
      await form.locator('input[type=email]').fill("svz-browser-"+(i===6?0:i)+"@example.test");
      const submitted=p.waitForResponse(r=>r.url().endsWith("/newsletter/subscribe"),{timeout:25000});
      await form.locator('button[type=submit]').click();
      const response=await submitted;assert.equal(response.status(),202);
      assert.ok((await response.json()).receipt);
      await p.waitForFunction(()=>{const v=JSON.parse(sessionStorage.getItem("sv-journey-tab-v1"));return v.subscribed&&!v.receipt});
      const ad="fb_svz26_"+code.replaceAll("_","-");
      assert.ok(visits.length && visits.every(v=>v.source===ad && v.id===visits[0].id));
      assert.ok(!JSON.stringify(visits).includes("@"));
      const last=visits.at(-1);
      if(i)assert.ok(last.pages.length>=2);
      assert.equal(last.finished,i%2===0);
      for(const field of ["directions","whatsapp","phone","locations"])assert.equal(last[field],1,field);
      console.log("Browser",code,last.pages,last.depth,last.finished);
      await p.close();
    }
    const report=await (await call("/api/members/admin/analytics?days=30",{cookie:sessionCookie})).json();
    const rows=report.journeys.campaign.daily;
    assert.equal(rows.length,7);
    for(const row of rows){
      assert.equal(row.visits,1);assert.equal(row.starts,1);
      assert.equal(row.signups,Number(row.ad!=="fb_svz26_02-07-06"));
    }
    for(const w of [1440,390]){
      const {p}=await setup(8,w);
      await p.goto(origin+"/nl/beheer/overzicht#facebook-varlaks");
      const panel=p.locator("#facebook-varlaks");
      await panel.waitFor();
      await p.evaluate(()=>document.fonts.ready);
      const total=panel.locator('[data-ad="total"]');
      const check=async (k,v)=>assert.equal((await total.locator('[data-field="'+k+'"]').innerText()).replace(/\s/g,""),v);
      await check("visits","7");await check("fieldClicks","7");await check("starts","7");await check("signups","6");await check("converted","85,7%");
      await panel.getByRole("button",{name:"Nieuw",exact:true}).click();
      assert.equal(await panel.locator("tbody tr").nth(1).getAttribute("data-ad"),"svz_02_07_06");
      await panel.getByRole("button",{name:"Nieuw",exact:true}).click();
      const date=panel.locator('input[type=date]').last();
      await date.fill(report.journeys.campaign.since);
      await check("visits","0");await check("converted","—");
      await panel.getByRole("button",{name:"Hele periode"}).click();
      await check("visits","7");
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await panel.evaluate(el=>{
        const flag=document.createElement("div");flag.innerText="TESTGEGEVENS · 7 gesimuleerde bezoeken";
        flag.style.cssText="font-size:14px;font-weight:700;color:#844418;padding:6px 12px;background:#fff2d6;margin-bottom:14px";
        el.prepend(flag);
      });
      await panel.evaluate(el=>window.scrollBy({top:el.getBoundingClientRect().top-230,behavior:'instant'}));
      await p.waitForTimeout(300);
      await panel.screenshot({path:resolve(output,"resultaten-"+w+".png")});
      await panel.getByRole("button",{name:"Actieve tijd"}).click();
      await check("t30","57,1%");
      await check("t60","28,6%");
      if(w>400)await panel.screenshot({path:resolve(output,"tijd.png")});
      await panel.getByRole("button",{name:"Scroll & film"}).click();
      await check("finished","4");await check("played","7");await check("d100","100%");
      if(w>400)await panel.screenshot({path:resolve(output,"film.png")});
      await panel.getByRole("button",{name:"Contact",exact:true}).click();
      for(const key of ["locations","directions","whatsapp","phone"]) await check(key,"7");
      if(w>400)await panel.screenshot({path:resolve(output,"contact.png")});
      await panel.getByRole("button",{name:"Alles",exact:true}).click();
      assert.equal(await total.locator("td").count(),27);
      await p.close();
    }
    assert.deepEqual(errors,[]);
    console.log("Campaign UI: all seven links, denied consent, cross-page signups, duplicates, sorting, date filters, actions, video and totals passed.",origin);
  }finally{
    await browser.close();
    sqlite.prepare("DELETE FROM varlaks_popup_v1 WHERE rowid>?").run(originalPopup);
    sqlite.exec("DELETE FROM newsletter_subscriptions WHERE email LIKE 'svz-browser-%@example.test'; DELETE FROM visitor_journeys");
    if(errors.length)console.warn(errors.slice(0,4));
  }
}
