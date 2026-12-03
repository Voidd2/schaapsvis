import { Schema } from "@/components/Schema";
import {
  winkelSchema,
  voorschotenSchema,
  organisatieSchema,
  websiteSchema,
} from "@/lib/seo";

/**
 * Selecteer de vestigingen die op deze pagina centraal staan.
 *
 * Wat er bewust NIET in staat: een aggregateRating met de Google-beoordelingen.
 * Google staat niet toe dat je beoordelingen die op een ándere site zijn
 * achtergelaten op je eigen site als sterrenwaardering markeert — dat levert in
 * het gunstigste geval niets op en in het ongunstigste een handmatige
 * maatregel. De beoordelingen worden wél gewoon getoond, met bronvermelding en
 * een link naar het Google-profiel, want daar mag je klanten prima op wijzen.
 */
export function JsonLd({ locale = "nl", locations = "shop" }: { locale?: string; locations?: "shop" | "both" | "none" }) {
  return (
    <Schema
      data={[
        ...(locations === "none" ? [] : [winkelSchema(locale)]),
        ...(locations === "both" ? [voorschotenSchema(locale)] : []),
        organisatieSchema(),
        websiteSchema(locale),

      ]}
    />
  );
}
