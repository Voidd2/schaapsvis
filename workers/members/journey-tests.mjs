import assert from "node:assert/strict";
import { journeySnapshot, visitCategory, journeySource, journeyPath, journeyVersion } from "../../src/lib/journey-shared.mjs";
import { storeJourney, forgetJourney, journeyReport } from "./src/journeys.mjs";

export async function checkJourneys({call,sqlite,env,sessionCookie,testDigest}) {
  const base={id:crypto.randomUUID(),consent:true,version:journeyVersion,seq:1,source:"facebook",pages:["/nl/varlaks"],lastPage:"/nl/varlaks",views:1,clicks:0,visibleMs:0};
  const post=(body,options={})=>call("/api/members/analytics/visits",{method:"POST",body,...options});
  for(const path of ["/nl/account","/nl/beheer/overzicht","/nl/bestellen","/nl/studentenkorting","/nl/varlaks?email=private@example.test","/nl/varlaks#private","/nl/assortiment/a%40b","https://bad.example/nl"]) {
    assert.equal(journeyPath(path),"",path);
    assert.equal(journeySnapshot({...base,pages:[path]}),null);
  }
  for(const path of ["/nl","/en/assortiment/kibbeling","/de/recepten/zalm","/nl/feestdagen/kerst","/nl/barbecue-gourmet"]) assert.equal(journeyPath(path),path);
  for(const [url,ref,expected] of [
    ["/nl?utm_source=facebook&utm_campaign=secret","","facebook"],
    ["/nl?utm_source=fb","","facebook"],
    ["/nl?utm_source=private@example.test","https://l.facebook.com/private?q=secret","facebook"],
    ["/nl","https://www.google.nl/search?q=private","google"],
    ["/en","https://www.google.co.uk/search","google"],
    ["/nl","https://google.example.nl/","other"],
    ["/nl","https://www.instagram.com/secret","instagram"],
    ["/nl","https://facebook.com.attacker.test/","other"],
    ["/nl","https://schaapsvishandel.nl/nl/account","direct_unknown"],
    ["/nl","","direct_unknown"],
  ]) assert.equal(journeySource(url,ref,env.SITE_ORIGIN),expected);
  assert.equal(journeySnapshot({...base,email:"secret@example.test"}).email,undefined,"ignore all raw form values");
  for(const change of [{consent:false},{version:"old"},{id:"bad"},{source:"secret@example.test"},{seq:0},{visibleMs:-1},{visibleMs:Infinity},{pages:Array(51).fill('/nl')},{views:0}]) {
    assert.equal((await post({...base,...change})).status,400);
  }
  assert.equal((await post(base,{headers:{Origin:"https://bad.example"}})).status,403);
  env.ANALYTICS_ENABLED="off";
  assert.equal((await post(base)).status,400);
  env.ANALYTICS_ENABLED="on";
  env.ANALYTICS_EXCLUDED_IP_HASH=await testDigest("192.0.2.17");
  assert.equal((await (await post(base,{headers:{"CF-Connecting-IP":"192.0.2.17"}})).json()).excluded,true);
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM visitor_journeys").get().n,0);
  delete env.ANALYTICS_EXCLUDED_IP_HASH;
  assert.equal((await post({...base,email:"private@example.test",referrer:"https://facebook.com/private"})).status,202);
  const first=sqlite.prepare("SELECT * FROM visitor_journeys").get();
  assert.notEqual(first.session_hash,base.id,"server stores a keyed hash, not the browser identifier");
  assert.ok(!JSON.stringify(first).includes("private"));
  assert.equal((await post({...base,seq:3,pages:["/nl/varlaks","/nl/recepten"],lastPage:"/nl/recepten",views:2,visibleMs:32000,clicks:1,emailEntered:true,subscribed:true})).status,202);
  await post({...base,seq:2});await post(base);
  const updated=sqlite.prepare("SELECT * FROM visitor_journeys").get();
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM visitor_journeys").get().n,1,"replays and heartbeat updates are one visit");
  assert.equal(updated.last_page,"/nl/recepten");assert.equal(updated.visible_ms,32000);assert.equal(updated.subscribed,1);
  assert.equal(updated.started_at,first.started_at);assert.equal(updated.expires_at,first.expires_at,"updates never extend retention");
  const report=await (await call("/api/members/admin/analytics?days=90",{cookie:sessionCookie})).json();
  assert.equal(report.journeys.summary.visits,1);assert.equal(report.journeys.summary.subscribed,1);assert.equal(report.journeys.retentionDays,30);
  assert.equal(report.journeys.summary.shortExits,0);assert.equal(report.journeys.summary.ended,0,"new visits are not classified as exits");
  assert.equal(report.journeys.recent[0].session_hash,undefined,"admin output does not expose session identifiers");
  assert.equal((await call("/api/members/admin/analytics")).status,403);
  const forget=id=>call("/api/members/analytics/visits/forget",{method:"POST",body:{id}});
  assert.equal((await forget(base.id)).status,202);
  await post({...base,seq:99});
  const erased=sqlite.prepare("SELECT * FROM visitor_journeys").get();
  assert.equal(erased.revoked,1);assert.equal(erased.pages,"[]");assert.equal(erased.source,"");assert.equal(erased.subscribed,0);
  assert.equal((await journeyReport(env,30)).summary.visits,0,"revoked data is absent from totals and routes");
  const pendingId=crypto.randomUUID();await forget(pendingId);await post({...base,id:pendingId});
  assert.equal((await journeyReport(env,30)).summary.visits,0,"forget-before-collection also defeats late requests");

  // Fixed-time fixtures check conversion denominators, short exits and retention boundaries.
  sqlite.exec("DELETE FROM visitor_journeys");
  const now=new Date("2026-11-10T12:00:00.000Z"),old=new Date("2026-11-10T11:00:00.000Z");
  await storeJourney(env,"fixture-short",{...base,visibleMs:5000},old);
  await storeJourney(env,"fixture-active",{...base,source:"google",visibleMs:5000},now);
  await storeJourney(env,"fixture-converted",{...base,visibleMs:60000,emailEntered:true,draftSaved:true,regionSelected:true,subscribed:true},old);
  await storeJourney(env,"fixture-revoked",base,old);await forgetJourney(env,"fixture-revoked",now);
  await storeJourney(env,"fixture-expired",base,new Date("2026-10-01T12:00:00.000Z"));
  const fixed=await journeyReport(env,90,now);
  assert.equal(fixed.summary.visits,3);assert.equal(fixed.summary.ended,2);assert.equal(fixed.summary.shortExits,1);
  assert.equal(fixed.summary.subscribed,1);assert.equal(fixed.summary.averageMs,70000/3);
  assert.equal(fixed.sources.find(row=>row.source==="facebook").visits,2);
  assert.equal(fixed.landings[0].visits,3);
  assert.equal(fixed.recent.length,3);assert.equal(fixed.since,"2026-10-12");
  sqlite.exec("DELETE FROM visitor_journeys");
  const origin="https://schaapsvishandel.nl";
  const tagged="/nl/varlaks?utm_source=facebook&utm_medium=paid_social&utm_campaign=varlaks_leiden_202612&utm_content=";
  for (const [index,code] of ["05","10","13","14","08_09_04","11_03_01","02_07_06"].entries()) {
    const href=tagged+"svz_"+code+"&fbclid=private";
    const source=visitCategory(href,"",origin);
    assert.equal(source,"fb_svz26_"+code.replaceAll("_","-"));
    assert.equal(journeySource(href,"",origin),"facebook");
    assert.equal(journeySnapshot({...base,source,consent:false}),null);
    assert.equal(journeySnapshot({...base,source,pages:["/nl"]}),null);
    await storeJourney(env,"ad-"+code,{...base,source,visibleMs:(index+1)*10000},old);
  }
  for(const href of [tagged+"private",tagged.replace("paid_social","social")+"svz_10",tagged.replace("202612","202701")+"svz_10",tagged.replace("varlaks?","contact?")+"svz_10"]) {
    assert.equal(visitCategory(href,"",origin),"facebook");
  }
  const adReport=await journeyReport(env,30,now);
  assert.equal(adReport.sources.length,1);
  assert.equal(adReport.campaign.daily.length,7);
  assert.equal(adReport.summary.averageMs,40000);
  assert.equal(adReport.sources[0].source,"facebook");
  assert.ok(!JSON.stringify(adReport).includes("private"));
  sqlite.exec("DELETE FROM visitor_journeys");
  // Exercise actual newsletter and visit endpoints with independent visits per creative.
  const dayRows=async()=> (await (await call("/api/members/admin/analytics?days=30",{cookie:sessionCookie})).json()).journeys.campaign.daily;
  const signup=async (email,i,consent=true)=>{
    const response=await call("/api/members/newsletter/subscribe",{method:"POST",
      headers:{"CF-Connecting-IP":"192.0.2."+(60+i)},body:{email,form:"footer",locale:"nl",consent:true,
      consentVersion:"footer-email-signup-v2",campaign:{consent,version:journeyVersion}}});
    assert.equal(response.status,202);
    return (await response.json()).receipt;
  };
  const ids=[];
  const codes=["05","10","13","14","08_09_04","11_03_01","02_07_06"];
  const times=[9999,10000,10001,30000,30001,60000,60001];
  for (const [i,code] of codes.entries()) {
    const source=visitCategory(tagged+"svz_"+code,"",origin);
    const id=crypto.randomUUID();ids.push(id);
    const tap={...base,id,source,fieldClicked:true};
    assert.equal((await post(tap)).status,202);
    await post(tap);
    const clicked=(await dayRows()).find(r=>r.ad===source);
    assert.deepEqual([clicked.fieldClicks,clicked.starts,clicked.signups],[1,0,0]);
    assert.deepEqual([clicked.contactVisits,clicked.whatsappVisits,clicked.phoneVisits],[0,0,0]);
    const start={...tap,seq:2,signupStarted:true,subscribed:true,new_signups:99};
    assert.equal((await post(start)).status,202);
    const final={...start,seq:3,pages:["/nl/varlaks","/nl/nieuwsbrief"],lastPage:"/nl/nieuwsbrief",views:2,
      activeMs:times[i],visibleMs:90000,depth:[0,25,50,75,90,100,25][i],played:i>1,finished:i>4,locations:i,directions:2,phone:i===2?0:1,whatsapp:i===3?0:3};
    const email="svz-qa-"+i+"@example.test";
    const receipt=await signup(email,i);
    assert.ok(receipt);
    await post({...final,receipt});await post({...final,receipt});await post({...start,seq:2});
    const duplicate=await signup(email.toUpperCase(),i);
    assert.ok(duplicate,"do not reveal subscription status");
    await post({...final,seq:4,receipt:duplicate});
    const row=(await dayRows()).find(r=>r.ad===source);
    assert.equal(row.visits,1);assert.equal(row.fieldClicks,1);assert.equal(row.signups,1);assert.equal(row.converted,1);
    assert.equal(row.activeMs,times[i]);assert.equal(row.starts,1);
    for(const n of [10,30,60]) assert.equal(row["t"+n],+(times[i]>n*1000));
    for(const n of [25,50,75,90,100]) assert.equal(row["d"+n],+(final.depth>=n));
    assert.deepEqual([row.contactVisits,row.whatsappVisits,row.phoneVisits],[1,Number(final.whatsapp>0),Number(final.phone>0)]);
    for(const field of ["locations","directions","phone","whatsapp","played","finished"]) assert.equal(row[field],+final[field]);
  }
  assert.equal((await dayRows()).length,7);
  const panel=(name,cookie=sessionCookie)=>call("/api/members/admin/analytics?days=30&section="+name,{cookie});
  assert.equal((await panel("campaign","")).status,403);
  assert.equal((await panel("campaign&format=html","")).status,403);
  assert.equal((await panel("invalid")).status,400);
  const basic=await panel("campaign&format=html");
  assert.equal(basic.status,200);
  assert.match(basic.headers.get("Cache-Control"),/no-store/);
  const html=await basic.text();
  assert.ok(html.includes("Bezoeken met contactklik"));
  assert.ok(html.includes("<td>7</td><td>6</td><td>6</td><td>18</td><td>6</td></tr>"));
  for (const code of codes) assert.ok(html.includes("svz_"+code));
  assert.ok(!html.includes("@example.test"));
  const compare=async()=>{
    const result=await panel("campaign");
    assert.equal(result.status,200);
    const {campaign}=await result.json();
    const raw=sqlite.prepare(`SELECT source AS ad, COUNT(*) AS visits, SUM(new_signups) AS signups,
      SUM(new_signups>0) AS converted FROM visitor_journeys JOIN campaign_engagement USING(session_hash)
      WHERE revoked=0 AND started_at>=? AND started_at<? AND expires_at>? GROUP BY source ORDER BY source`)
      .all(campaign.since,new Date(Date.parse(campaign.until)+86400000).toISOString(),new Date().toISOString());
    assert.deepEqual(campaign.daily.map(({ad,visits,signups,converted})=>({ad,visits,signups,converted})),
      raw.map(row=>({...row})));
    return campaign.daily;
  };
  assert.equal((await compare()).length,7);
  const original=env.DB.prepare;
  try {
    env.DB.prepare=function(sql){ if(sql.includes("FROM site_analytics_daily"))throw new Error("site panel unavailable");return original.call(this,sql); };
    assert.equal((await panel("site")).status,503);
    assert.equal((await panel("campaign")).status,200);
    assert.equal((await panel("page")).status,200);
    assert.equal((await panel("journeys")).status,200);
  } finally {env.DB.prepare=original;}
  const pageStats=async()=> (await (await call("/api/members/admin/analytics?days=30",{cookie:sessionCookie})).json());
  const pageRows=async()=> (await pageStats()).journeys.varlaksPage;
  assert.deepEqual(await pageRows(),[],"legacy visits do not dilute the new metrics");
  const pageId=crypto.randomUUID();
  const visit={...base,id:pageId,source:"google",pages:["/nl","/en/varlaks"],views:2,lastPage:"/en/varlaks",
    visibleMs:65000,varlaks:{narrow:true,visibleMs:42100,activeMs:32000,depth:75,sections:["film","order","order","private"],
      fieldClicked:true,signupStarted:true,whatsapp:true,played:true,new_signups:44}};
  await post({...visit,consent:false});
  assert.deepEqual(await pageRows(),[]);
  await post(visit);
  const newAddress="svz-qa-page@example.test";
  const receipt=await signup(newAddress,8);
  assert.ok(receipt);
  await post({...visit,seq:3,pageReceipt:true,receipt});
  await post({...visit,seq:4,pageReceipt:true,receipt});
  await post({...visit,seq:2,varlaks:{depth:25,sections:["facts"]}});
  await post({...visit,seq:5,lastPage:"/nl/contact",pages:[...visit.pages,"/nl/contact"],views:3,visibleMs:99000,varlaks:{depth:100}});
  const [g]=await pageRows();
  assert.equal(g.channel,"google");
  assert.deepEqual([g.visits,g.activeMs,g.visibleMs,g.t30,g.t60,g.d75,g.d100],[1,32000,42100,1,0,1,0]);
  assert.deepEqual([g.facts,g.film,g.order,g.faq,g.whatsapp,g.narrow,g.played],[1,1,1,0,1,1,1]);
  assert.deepEqual([g.fieldClicks,g.starts,g.signups,g.converted],[1,1,1,1]);
  assert.equal((await dayRows()).length,7);
  assert.ok(!JSON.stringify(g).includes("private"));
  const both={...visit,source:"fb_svz26_05",id:crypto.randomUUID(),pages:["/nl/varlaks"],lastPage:"/nl/varlaks",pageReceipt:true};
  await post({...both,receipt:await signup(newAddress,8)});
  assert.equal((await pageRows()).find(r=>r.channel==="ads").signups,0);
  const bothReceipt=await signup("svz-qa-both@example.test",9);
  await post({...both,seq:2,receipt:bothReceipt});
  await post({...both,seq:3,receipt:bothReceipt});
  assert.equal((await pageRows()).find(r=>r.channel==="ads").signups,1);
  assert.equal((await dayRows()).find(r=>r.ad===both.source).signups,2);
  await forget(both.id);await forget(pageId);await post({...visit,seq:50});
  assert.deepEqual(await pageRows(),[]);
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM varlaks_page_visits").get().n,0);
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM newsletter_field_clicks").get().n,7);
  const beforeSaved=(await pageStats()).varlaksSaved;
  for (const address of ["svz-qa-footer","svz-qa-footer"]) {
    const res=await call("/api/members/newsletter/subscribe",{method:"POST",headers:{"CF-Connecting-IP":"192.0.2.78"},
      body:{email:address+"@example.test",form:"footer",signupPage:"varlaks",locale:"de",consent:true,consentVersion:"footer-email-signup-v2"}});
    assert.equal(res.status,202);
  }
  assert.deepEqual((await pageStats()).varlaksSaved,{total:beforeSaved.total+1,popup:beforeSaved.popup});
  console.log("Varlaks page visits, sections, consent, conversions and erasure passed.");
  for (const [i,code] of codes.entries()) {
    const source=visitCategory(tagged+"svz_"+code+"#film","",origin);
    const snapshot={...base,id:ids[i],seq:10,source,depth:90,
      varlaks:{sections:["reachV2","film","film","order","emailForm"],depth:90}};
    await post(snapshot);await post(snapshot);
    const row=(await compare()).find(r=>r.ad===source);
    assert.deepEqual([row.observed,row.d90,row.filmReach,row.orderReach,row.formReach],[1,1,1,1,1]);
  }
  const known="svz-qa-0@example.test";
  sqlite.prepare("UPDATE newsletter_subscriptions SET status='unsubscribed' WHERE email=?").run(known);
  const other={...base,id:ids[1],source:"fb_svz26_10",seq:11};
  await post({...other,receipt:await signup(known,0)});
  assert.equal((await dayRows()).find(r=>r.ad===other.source).signups,1,"reactivation is not acquisition");
  await post({...other,seq:12,source:"fb_svz26_05",phone:998});
  assert.equal((await dayRows()).find(r=>r.ad===other.source).phone,1,"cannot overwrite first source");
  assert.equal(await signup("svz-qa-7@example.test",7,false),undefined);
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM campaign_receipts").get().n,0);
  assert.equal((await forget(ids[0])).status,202);
  await post({...other,id:ids[0],source:"fb_svz26_05",seq:11});
  assert.equal((await dayRows()).length,6);
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM campaign_engagement").get().n,6);
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM newsletter_field_clicks").get().n,6);
  sqlite.exec("DELETE FROM visitor_journeys;DELETE FROM newsletter_subscriptions WHERE email LIKE 'svz-qa-%@example.test'");
  console.log("All seven ads: strict time thresholds, scroll, video, clicks, replays, duplicates, reactivation and erasure passed.");
  console.log("Visitor journeys: consent, source sanitisation, deduplication, exclusion, reports and erasure passed.");
}
