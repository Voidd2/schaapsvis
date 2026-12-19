import Link from "next/link";

type TopicEntry = { slug: string; title: string; group: string };

/** Compact, server-rendered shortcuts across all pages of a collection. */
export function TopicIndex({ heading, entries, base, locale }: {
  heading: string;
  entries: TopicEntry[];
  base: "/blog" | "/recepten";
  locale: string;
}) {
  const groups = new Map<string, TopicEntry[]>();
  for (const entry of entries) {
    const list = groups.get(entry.group) ?? [];
    list.push(entry);
    groups.set(entry.group, list);
  }
  const { compare } = new Intl.Collator(locale);
  return (
    <details className="mt-8 border-y border-sky-200">
      <summary className="cursor-pointer py-5 font-semibold">{heading}</summary>
      <nav aria-label={heading} className="columns-1 gap-10 pb-4 sm:columns-2 lg:columns-3">
        {[...groups.keys()].sort(compare).map(group => (
          <div className="mb-6 break-inside-avoid" key={group}>
            <h3 className="text-xl">{group}</h3>
            <ul className="mt-2">
              {groups.get(group)!.sort((a, b) => compare(a.title, b.title)).map(item => (
                <li key={item.slug}>
                  <Link prefetch={false} href={`/${locale}${base}/${item.slug}`}
                    className="block py-2 underline underline-offset-4">{item.title}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
    </details>
  );
}
