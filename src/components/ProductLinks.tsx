import Link from "next/link";
import { productHref } from "@/lib/product-href";
import { localizedProduct } from "@/lib/product-localization";

export function ProductLinks({ locale, slugs }: { locale: string; slugs: string[] }) {
  return <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
    {slugs.map(slug => {
      const product = localizedProduct(slug, locale);
      return product && <li key={slug}><Link className="underline underline-offset-4" href={productHref(locale, slug)}>{product.naam}</Link></li>;
    })}
  </ul>;
}
