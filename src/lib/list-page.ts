export const PAGE_SIZE = 9;

export function pageItems<T>(items: readonly T[], page: number) {
  return items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
}

export function listDescription(locale: string, page: number, items: { title: string }[], section: "blog" | "recepten") {
  const recipes = section === "recepten";
  const intro = locale === "de"
    ? `${recipes ? "Fischrezepte" : "Aus unserem Fischgeschäft"} von Schaap’s, Seite ${page}`
    : locale === "en"
      ? `${recipes ? "Fish recipes" : "Stories from the fish counter"} from Schaap’s, page ${page}`
      : `${recipes ? "Visrecepten" : "Verhalen uit de viswinkel"} van Schaap’s, pagina ${page}`;
  const parts = [intro];
  for (const item of items) {
    if (parts.length > 1 && parts.join(" · ").length + item.title.length + 3 > 155) break;
    parts.push(item.title);
  }
  return parts.join(" · ");
}

export function listPage(value: string | string[] | undefined, count: number) {
  const last = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const n = typeof value === "string" && /^[1-9]\d*$/.test(value) ? Number(value) : 1;
  return { page: Math.min(n, last), last };
}
export function pagePath(path: string, n: number) { return n > 1 ? path + "?pagina=" + n : path; }
