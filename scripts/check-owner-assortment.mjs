// Owner-approved inventory regression; optional read-only HTTP checks.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),ts=require('typescript'),cache=new Map();
function load(name){
 const file=path.resolve('src/lib',name+'.ts');
 if(cache.has(file))return cache.get(file);
 const exports={};cache.set(file,exports);
 const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
 new Function('exports','require',code)(exports,n=>n.startsWith('./')?load(n.slice(2)):n.startsWith('@/lib/')?load(n.slice(6)):require(n));
 return exports;
}
const decisions=JSON.parse(fs.readFileSync('src/lib/assortiment-besluiten.json','utf8'));
const {products}=load('assortiment-data'),{productPhoto}=load('product-beeld');
const {productAvailability}=load('product-availability');
const {productHref}=load('product-href');
const recipes=load('recepten').recepten,blogs=load('blog').blogPosts;
const slugs=new Set(products.map(p=>p.slug));
assert.equal(slugs.size,products.length,'Unique catalogue entries');
assert.equal(products.length,decisions.originalCount-decisions.removed.length+decisions.added.length);
for(const slug of decisions.removed)assert.ok(!slugs.has(slug),'Removed '+slug);
for(const slug of decisions.added)assert.ok(slugs.has(slug),'Added '+slug);
for(const [slug,status] of Object.entries(decisions.availability))assert.equal(products.find(p=>p.slug===slug)?.beschikbaar,status,slug+' owner availability');
for(const r of recipes)assert.ok(!r.hoofdproduct||slugs.has(r.hoofdproduct),'Recipe product '+r.slug);
for(const r of recipes)for(const slug of r.geschiktVoor??[])assert.ok(slugs.has(slug),'Suitable recipe product '+r.slug+'/'+slug);
for(const b of blogs)for(const link of b.gerelateerdeLinks??[]){
 const slug=link.href.match(/^\/assortiment\/([^/?#]+)/)?.[1];
 if(slug)assert.ok(slugs.has(slug),'Retired blog link '+b.slug+' '+slug);
}
for(const [slug,target] of Object.entries(decisions.aliases)){
 assert.ok(decisions.removed.includes(slug),'Alias source is removed');
 const [,kind,targetSlug]=target.split('/');
 if(kind==='assortiment')assert.ok(slugs.has(targetSlug),'Alias product exists');
 if(kind==='recepten')assert.ok(recipes.some(r=>r.slug===targetSlug),'Alias recipe exists');
}
for(const p of products)for(const l of ['nl','en','de']){
 const photo=productPhoto(p,l),stock=productAvailability(p,l);
 assert.ok(photo?.src.startsWith('/images/'),'Self-hosted photo '+p.slug);
 assert.ok(fs.existsSync('public'+photo.src),'Local bytes '+p.slug);
 assert.ok(photo.alt&&stock.label&&(stock.note||stock.regular),'Localized photo and stock '+l+'/'+p.slug);
 if(photo.credit)assert.ok(!/hartevelt|visarend|visenmaatjes/i.test(photo.credit.source),'No competitor source link');
}
assert.equal(products.find(p=>p.slug==='inktvis').beschikbaar,'request');
const {localizedProduct}=load('product-localization');
for (const [locale, fish, wheat] of [['nl', 'VIS', 'TARWEBLOEM'], ['en', 'FISH', 'WHEAT FLOUR'], ['de', 'FISCH', 'WEIZENMEHL']]) {
 const kibbeling=localizedProduct('kibbeling', locale);
 assert.doesNotMatch([kibbeling.naam, kibbeling.desc, kibbeling.ingredienten].join(' '), /pollak|pollack|pollock|seelachs|koolvis/i, locale+' kibbeling copy');
 assert.ok(kibbeling.ingredienten.includes('['+fish+']') && kibbeling.ingredienten.includes(wheat), locale+' kibbeling ingredients');
}
assert.match(products.find(p=>p.slug==='lekkerbek').desc,/heek/i);
const origin=process.argv[2];let removedRoutes=0,activePages=0,redirects=0,productPagesWithRecipeIndex=0,productRecipeLinks=0;const linkedRecipeSlugs=new Set(),recipeSlugs=new Set(recipes.map(r=>r.slug));
if(origin){
 const sitemap=await(await fetch(origin+'/sitemap.xml')).text();
 const tasks=['nl','en','de'].flatMap(l=>[
  ...decisions.removed.map(slug=>({l,slug,removed:true})),
  ...products.map(p=>({l,slug:p.slug,product:p}))
 ]);
 const concurrency=/^http:\/\/(localhost|127\.0\.0\.1):/.test(origin)?1:5;
 await Promise.all(Array.from({length:concurrency},async()=>{
  while(tasks.length){
   const task=tasks.shift(),url=origin+'/'+task.l+'/assortiment/'+task.slug;
   const r=await fetch(url,{redirect:'manual'});
   if(task.removed){
    assert.ok(!sitemap.includes('<loc>https://schaapsvishandel.nl/'+task.l+'/assortiment/'+task.slug+'</loc>'),'Retired sitemap URL');
    const target=decisions.aliases[task.slug];
    assert.equal(r.status,target?308:404,url);
    if(target){assert.equal(new URL(r.headers.get('location'),origin).href,new URL('/'+task.l+target,origin).href);redirects++;}
    removedRoutes++;await r.text();continue;
   }
   if(task.slug==='varlaks-zalm'){
    const film='/'+task.l+'/varlaks#film';
    assert.equal(productHref(task.l,task.slug),film);
    assert.equal(r.status,308,url);
    assert.equal(new URL(r.headers.get('location'),origin).href,new URL(film,origin).href);
    await r.text();
    const page=await fetch(new URL(film,origin),{redirect:'manual'});
    assert.equal(page.status,200,film);
    assert.match(await page.text(),/id="film"/);
    redirects++;continue;
   }
   assert.equal(r.status,200,url);const html=await r.text();
   const main=html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1]??'';
   const imgTags=[...main.matchAll(/<img\b[^>]*>/g)].map(m=>m[0]);
   assert.ok(imgTags.length>0,'Photo rendered '+url);
   for(const tag of imgTags)assert.ok(!/src="https?:\/\/(?!www\.schaapsvishandel\.nl)/.test(tag),'External image server '+url);
   assert.ok(!/href="[^"]*(?:hartevelt|visarend|visenmaatjes)/i.test(main),'Competitor link '+url);
   assert.ok(!/href="\/[^"]*\/bestellen/.test(main),'No ordinary product checkout '+url);
   const recipeIndexHref='/'+task.l+'/recepten';
   const hrefs=[...main.matchAll(/href="([^"]+)"/g)].map(match=>match[1]);
   assert.ok(hrefs.includes(recipeIndexHref),'Recipe index link '+url);productPagesWithRecipeIndex++;
   for(const href of hrefs){const match=href.match(new RegExp('^/'+task.l+'/recepten/([^/?#]+)$'));if(!match)continue;assert.ok(recipeSlugs.has(match[1]),'Linked recipe exists '+url+' -> '+match[1]);const recipe=recipes.find(r=>r.slug===match[1]);assert.ok(recipe.hoofdproduct===task.slug||recipe.geschiktVoor?.includes(task.slug),'Recipe must be explicitly matched to product '+task.slug+' -> '+recipe.slug);linkedRecipeSlugs.add(task.l+'/'+match[1]);productRecipeLinks++;}
   activePages++;
  }
 }));
 for(const target of linkedRecipeSlugs){const [locale,slug]=target.split('/');const response=await fetch(`${origin}/${locale}/recepten/${slug}`);assert.equal(response.status,200,'Linked recipe route '+target);await response.text();}
}
console.log(JSON.stringify({products:products.length,removedOrMerged:decisions.removed.length,added:decisions.added.length,availabilityRules:Object.keys(decisions.availability).length,recipes:recipes.length,allPhotosSelfHosted:true,removedRoutes,redirects,activePages,productPagesWithRecipeIndex,productRecipeLinks,linkedRecipeRoutes:linkedRecipeSlugs.size,ordersSent:0,messagesSent:0,failures:0}));
