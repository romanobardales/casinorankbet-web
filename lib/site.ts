export const SITE_URL = "https://www.casinorankbet.com";
export const SITE_NAME = "CasinoRankBet";

const COUNTRY_HREFLANG: Record<string, string> = {
  chile: "es-CL",
  mexico: "es-MX",
  peru: "es-PE",
  colombia: "es-CO",
  argentina: "es-AR",
};

const COUNTRY_OG_LOCALE: Record<string, string> = {
  chile: "es_CL",
  mexico: "es_MX",
  peru: "es_PE",
  colombia: "es_CO",
  argentina: "es_AR",
};

export function getCountryHreflang(countrySlug: string): string {
  return COUNTRY_HREFLANG[countrySlug.toLowerCase()] ?? "es-CL";
}

export function getCountryOgLocale(countrySlug: string): string {
  return COUNTRY_OG_LOCALE[countrySlug.toLowerCase()] ?? "es_CL";
}

export function unwrapRelation<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

export function formatSlugLabel(slug: string): string {
  return slug
    .trim()
    .split("-")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function buildCanonicalPath(...segments: string[]): string {
  const cleaned = segments
    .map((segment) => segment.trim().replace(/^\/+|\/+$/g, "").toLowerCase())
    .filter(Boolean);

  return cleaned.length > 0 ? `/${cleaned.join("/")}` : "/";
}
