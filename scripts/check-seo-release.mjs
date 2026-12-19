// Read-only release checks. Never sends a message or submits an order.
import { registerHooks } from 'node:module';

const origin = process.argv[2] || 'http://localhost:3000';
const canonicalOrigin = 'https://schaapsvishandel.nl';
const locales = ['nl','en','de'];
const decodeUrl = value => value.replaceAll('&amp;', '&');
const pathWithQuery = url => url.pathname + url.search;
const locked = process.argv.includes('--locked');
const attr=(tag,name)=>tag.match(new RegExp('\\b'+name+'="([^"]*)"','i'))?.[1];
const images=new Set();
// Regenerate with audit-content-data.mjs after changing the canonical product source.
const inventory=JSON.parse(await (await import('node:fs/promises')).readFile(new URL('../docs/seo/content-inventory.json',import.meta.url),'utf8'));
const expectedPrices=new Map(inventory.festive.map(p=>[p.slug,p.priceCents]));
const failures = [];
const warnings = [];
const titles = new Map();
const descriptions = new Map();
const pageResults = [];
const sitemapResponse = await fetch(origin + '/sitemap.xml');
const xml = await sitemapResponse.text();
const sitemapUrls = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => new URL(decodeUrl(m[1])));
const paths = sitemapUrls.map(pathWithQuery);
if (locked) {
  if (paths.length) failures.push('Locked sitemap exposes URLs');
  const robots = await (await fetch(origin + '/robots.txt')).text();
  if (!/Disallow: \/\s*(?:\n|$)/.test(robots)) failures.push('Locked robots does not block crawling');
  for (const path of ['/nl','/en/feestdagen','/de/assortiment/kabeljauwfilet','/nl/account','/nl/beheer/start']) {
    const response=await fetch(origin+path,{redirect:'manual'}),html=await response.text();
    if(!response.headers.get('x-robots-tag')?.includes('noindex')) failures.push({path,issue:'Locked HTML missing noindex header'});
    if(!html.includes('/api/unlock')) failures.push({path,issue:'Anonymous request did not render password form; test outside IP allowlist'});
  }
  const result={profile:'locked',failures}; console.log(JSON.stringify(result,null,2));
  if(process.argv[3]&&!process.argv[3].startsWith('--'))await (await import('node:fs/promises')).writeFile(process.argv[3],JSON.stringify(result,null,2));
  process.exit(failures.length?1:0);
}
if (!xml.includes('<urlset') || !paths.length) throw new Error('Public sitemap unavailable');
// Read the same current posts as the site, including editorial corrections.
// Node's native TypeScript loader needs explicit extensions for local imports.
const library = new URL('../src/lib/', import.meta.url);
const resolver = registerHooks({
  resolve(specifier, context, next) {
    if (context.parentURL?.startsWith(library.href) && /^\.\/[\w-]+$/.test(specifier)) specifier += '.ts';
    return next(specifier, context);
  },
});
const { blogPosts } = await import('../src/lib/blog.ts').finally(() => resolver.deregister());
const { seasonalCatalogOpen, seasonalPathPaused } = await import('../src/lib/seasonal-availability.ts');
const { listPage, pagePath } = await import('../src/lib/list-page.ts');
const expectedArticles = new Map(blogPosts.map(post => [post.slug, post]));
const publicPaths = new Set(paths);
if (publicPaths.size !== paths.length) failures.push('Duplicate sitemap URLs');
for (const url of sitemapUrls) {
  const path = pathWithQuery(url);
  if (url.origin !== canonicalOrigin || url.hash) failures.push({path,issue:'Invalid canonical sitemap URL'});
  if (/\/(?:account|beheer|bestellen|bezorgen)(?:\/|$)/.test(url.pathname) || seasonalPathPaused(url.pathname)) {
    failures.push({path,issue:'Private, retired or paused route in sitemap'});
  }
}
for (const locale of locales) {
  for (const slug of expectedArticles.keys()) {
    const path = `/${locale}/blog/${slug}`;
    if (!publicPaths.has(path)) failures.push({path,issue:'Blog article absent from sitemap'});
  }
  for (const section of ['blog','recepten']) {
    const base = `/${locale}/${section}`;
    const { last } = listPage(undefined, paths.filter(path => path.startsWith(base + '/')).length);
    for (let n = 1; n <= last; n++) {
      const path = pagePath(base,n);
      if (!publicPaths.has(path)) failures.push({path,issue:'Missing list page in sitemap'});
    }
  }
}
const robotsResponse = await fetch(origin + '/robots.txt');
const robots = await robotsResponse.text();
if (!robots.includes('Sitemap:') || /Disallow: \/\s*(?:\n|$)/.test(robots)) failures.push('Robots blocks public site');
const links = new Set();
const queue = [...paths];
let pagesChecked = 0, dishSchemas = 0;
const concurrency=/^http:\/\/(localhost|127\.0\.0\.1):/.test(origin)?1:6;
await Promise.all(Array.from({length: concurrency}, async () => {
  while (queue.length) {
    const path = queue.shift();
    const response = await fetch(origin + path, {redirect:'manual'});
    const html = await response.text();
    const problems = [];
    const head=html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1]||'';
    if(!/name="description" content="[^"]+"/.test(head))problems.push('Description missing from initial document head');
    if (response.status !== 200) problems.push('HTTP ' + response.status);
    if (response.headers.get('x-robots-tag')?.includes('noindex')) problems.push('Header noindex');
    if (!/<title>[^<]+<\/title>/.test(html)) problems.push('Missing title');
    if (!/name="description" content="[^"]+"/.test(html)) problems.push('Missing description');
    if (!/rel="canonical" href="https:\/\/schaapsvishandel\.nl\//.test(html)) problems.push('Missing apex canonical');
    if (!/property="og:image" content="https:\/\//.test(html)) problems.push('Missing OG image');
    if (!/property="og:url" content="https:\/\//.test(html)) problems.push('Missing OG URL');
    if (!/name="twitter:card" content="summary_large_image"/.test(html)) problems.push('Missing Twitter card');
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1] ?? '';
    const description = html.match(/name="description" content="([^"]+)"/)?.[1] ?? '';
    const canonical = html.match(/rel="canonical" href="([^"]+)"/)?.[1];
    const language = html.match(/<html[^>]*\blang="([^"]+)"/)?.[1];
    if (language !== path.split('/')[1]) problems.push('Incorrect HTML language');
    const alternates=Object.fromEntries([...html.matchAll(/<link\b[^>]*>/gi)].map(m=>[attr(m[0],'hreflang'),decodeUrl(attr(m[0],'href')||'')]).filter(([lang])=>lang));
    for(const locale of ['nl','en','de','x-default']) {
      const target=`https://schaapsvishandel.nl/${locale==='x-default'?'nl':locale}${path.slice(3)}`;
      if(alternates[locale]!==target)problems.push('Incorrect hreflang '+locale);
      if(!publicPaths.has(pathWithQuery(new URL(target))))problems.push('Hreflang target outside canonical sitemap '+locale);
    }
    if (decodeUrl(canonical || '') !== canonicalOrigin + path) problems.push('Sitemap URL differs from canonical');
    for (const [map, value, kind] of [[titles, title, 'title'], [descriptions, description, 'description']]) {
      if (value && map.has(value)) warnings.push({path, issue: `Duplicate ${kind}`, alsoAt: map.get(value)});
      else if (value) map.set(value, path);
    }
    if (title.length > 75) warnings.push({path, issue:'Long title', length:title.length});
    for (const image of html.matchAll(/<img\b[^>]*>/g)) {
      if (!/\balt="/.test(image[0])) problems.push('Image without alt attribute');
      const src=attr(image[0],'src')?.replaceAll('&amp;','&');
      if(src?.startsWith('/')){
        const url=new URL(src,origin),original=url.searchParams.get('url');
        images.add(original?.startsWith('/')?original:url.pathname);
      }
    }
    if ((html.match(/<h1\b/g) || []).length !== 1) problems.push('H1 count');
    if (html.includes('"FishStore"')) problems.push('Invalid FishStore schema');
    if (/content="noindex/.test(html)) problems.push('Page noindex');
    for (const [,href] of html.matchAll(/<a\b[^>]*href="([^"]+)"/g)) {
      if (/^\/(nl|en|de)\/bezorgen(?:\/|$)/.test(href)) problems.push('Obsolete delivery link ' + href);
      if ((href.startsWith('/') && !href.startsWith('//')) || href.startsWith('?') || href.startsWith(canonicalOrigin + '/')) {
        const url = new URL(decodeUrl(href), canonicalOrigin + path);
        const link = pathWithQuery(url);
        if (url.origin !== canonicalOrigin) problems.push('Unexpected internal link origin ' + href);
        else links.add(link);
        if (/^\/(?:nl|en|de)\/(?:blog|recepten)$/.test(url.pathname) && url.searchParams.has('pagina') && !publicPaths.has(link)) {
          problems.push('Pagination link outside canonical sitemap ' + link);
        }
      }
    }
    let articleCount = 0;
    for (const [,body] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      const data = JSON.parse(body);
      const schemas = Array.isArray(data) ? data : [data];
      for (const schema of schemas) {
        if(schema['@type']==='Product' && schema.offers?.availability) problems.push('Unverified product stock claim');
        if(schema['@type']==='FAQPage') problems.push('Obsolete FAQ rich-result markup');
        if(schema.aggregateRating && ['GroceryStore','LocalBusiness','Organization'].includes(schema['@type']))problems.push('Self-serving review markup');
        if(schema['@type']==='Recipe'&&!schema.image?.length)warnings.push({path,issue:'No prepared-dish image; not eligible for Recipe rich results'});
        if(schema['@type']==='Recipe'&&(!schema.recipeIngredient?.length||!schema.recipeInstructions?.length||!schema.recipeYield||!schema.totalTime))problems.push('Incomplete recipe content');
        if(schema['@type']==='Product'&&schema.offers&&(!(Number(schema.offers.price)>0)||schema.offers.priceCurrency!=='EUR'))problems.push('Invalid known product price');
        if(schema['@type']==='Product'&&schema.offers){
          const expected=expectedPrices.get(path.split('/').at(-1));
          if(expected===undefined||Math.round(Number(schema.offers.price)*100)!==expected)problems.push('Offer differs from canonical price inventory');
        }
        if(schema['@type']==='Article'){
          articleCount++;
          const article=expectedArticles.get(path.split('/').at(-1));
          if(!article || schema.datePublished!==article.datum || schema.dateModified!==(article.bijgewerkt??article.datum))problems.push('Article dates differ from source');
        }
        if (schema['@type'] === 'Recipe' && schema.image?.length) dishSchemas++;
        if (path.endsWith('/gravlaks') && schema['@type'] === 'Recipe' && schema.totalTime !== 'PT48H25M') problems.push('Incorrect gravlaks duration');
      }
    }
    if (/^\/(?:nl|en|de)\/blog\/[^/]+$/.test(path) && articleCount !== 1) problems.push('Expected one Article schema');
    if (problems.length) failures.push({path, problems});
    // Keep the outline for editorial review. Dialog/aside headings need human context;
    // do not blindly fail valid pages merely because a level is skipped.
    const contentHtml=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1]||'';
    const headings=[...contentHtml.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)].map(m=>({level:Number(m[1]),text:m[2].replace(/<[^>]*>/g,'').trim()}));
    pageResults.push({path, status:response.status, language, title, description, canonical, alternates, headings, h1Count:(html.match(/<h1\b/g)||[]).length, problems});
    pagesChecked++;
  }
}));
// Each exact sitemap URL, including its query string, already had a direct HTTP check.
const linkQueue = [...links].filter(path => !publicPaths.has(path));
await Promise.all(Array.from({length: concurrency}, async () => {
  while (linkQueue.length) {
    const path = linkQueue.shift();
    const response = await fetch(origin + path, {redirect:'manual'});
    await response.text();
    if (response.status !== 200) failures.push({link:path, status:response.status});
  }
}));
async function checkRedirect(path, status, target) {
  const response = await fetch(origin + path, {redirect:'manual'});
  await response.text();
  const location = response.headers.get('location');
  if (response.status !== status || !location || new URL(location, origin).href !== new URL(target, origin).href) {
    failures.push({path, status:response.status, location, expectedStatus:status, target});
  }
}
async function checkPrivate(path) {
  const response = await fetch(origin + path, {redirect:'manual'});
  const html = await response.text();
  const noindex = /name="robots" content="noindex/.test(html) || response.headers.get('x-robots-tag')?.includes('noindex');
  if (response.status !== 200 || !noindex) failures.push({path,status:response.status,issue:'Expected private page with noindex'});
}
for (const locale of locales) {
  const base = '/' + locale;
  for(const kind of ['assortiment','feestdagen','recepten','blog']){
    const path=`/${locale}/${kind}/audit-nonexistent-verify-404`;
    if (seasonalPathPaused(path)) {
      await checkRedirect(path, 307, base + '/assortiment');
      continue;
    }
    const response=await fetch(origin+path,{redirect:'manual'});await response.text();
    if(response.status!==404)failures.push({path,status:response.status,issue:'Unknown resource must be 404'});
  }
  await checkRedirect(base + '/frischer-fisch-leiden', 308, base + '/viswinkel-leiden');
  await checkRedirect(base + '/account/klant', 308, base + '/aanbiedingen');
  await checkRedirect(base + '/beheer/emaildeals', 308, base + '/beheer/emailadressen');
  for(const path of ['account','beheer/start','beheer/beveiliging','beheer/emailadressen','beheer/klanten','beheer/overzicht','beheer/studenten']){
    await checkPrivate(base + '/' + path);
  }
  for (const query of ['category=vis&utm_source=audit','zoek=zalm&categorie=verse-vis']) {
    const path = base + '/assortiment?' + query;
    const filtered = await fetch(origin + path, {redirect:'manual'});
    const filteredHtml = await filtered.text();
    if(filtered.status !== 200 || !filteredHtml.includes(`rel="canonical" href="${canonicalOrigin}${base}/assortiment"`))failures.push({path, issue:'Filter canonical'});
  }
  await checkRedirect(base + '/bezorgen', 308, base + '/visschalen');
  for (const city of ['leiden','voorschoten']) {
    await checkRedirect(base + '/bezorgen/' + city, 308, base + '/viswinkel-' + city);
  }
  if (seasonalCatalogOpen) {
    await checkPrivate(base + '/bestellen');
  } else {
    for (const route of ['bestellen','visschalen','feestdagen','barbecue-gourmet','gourmetschotel','relatiegeschenken']) {
      await checkRedirect(base + '/' + route, 307, base + '/assortiment');
    }
  }
}
for(const image of images){const response=await fetch(origin+image,{method:'HEAD'});if(response.status!==200)failures.push({image,status:response.status});}
const result = {pagesChecked, internalLinksChecked:links.size, imagesChecked:images.size, recipesWithDishImage: dishSchemas, deliveryRedirectsChecked:9, publicRobots:!robots.includes('Disallow: /\n'), failures, warnings};
console.log(JSON.stringify(result, null, 2));
if (process.argv[3]) {
  const fs = await import('node:fs/promises');
  await fs.writeFile(process.argv[3], JSON.stringify({...result, pages:pageResults}, null, 2));
}
if (failures.length) process.exitCode = 1;
