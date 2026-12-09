import { cacheLife, cacheTag } from "next/cache";
import type { MetadataRoute } from "next";
import { supabase } from "@/lib/supabase";
import { SITE_URL, buildCanonicalPath, unwrapRelation } from "@/lib/site";
import { getCanonicalComparePairs } from "@/lib/casinos";

type SitemapRow = {
  published_at: string | null;
  countries: { slug: string } | { slug: string }[];
  payment_methods: { slug: string } | { slug: string }[];
  game_types: { slug: string } | { slug: string }[];
  bonus_types: { slug: string } | { slug: string }[];
};

type ActiveOfferRow = {
  countries: { slug: string } | { slug: string }[];
  bonus_types: { slug: string } | { slug: string }[];
};

type CasinoSitemapRow = {
  slug: string;
  affiliate_status: string | null;
  updated_at: string | null;
};

async function getSitemapEntries(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("hours");
  cacheTag("seo-guides", "casino-offers", "casinos", "sitemap");

  const [{ data: guideRows }, { data: activeOffers }, { data: casinoRows }] =
    await Promise.all([
      supabase
        .from("seo_content")
        .select(`
          published_at,
          countries!inner(slug),
          payment_methods!inner(slug),
          game_types!inner(slug),
          bonus_types!inner(slug)
        `)
        .limit(500),
      supabase
        .from("casino_offers")
        .select(`
          countries!inner(slug),
          bonus_types!inner(slug)
        `)
        .eq("is_active", true),
      supabase
        .from("casinos")
        .select("slug, affiliate_status, updated_at")
        .order("updated_at", { ascending: false })
        .limit(50),
    ]);

  const activeBonusKeys = new Set<string>();
  for (const row of (activeOffers as ActiveOfferRow[] | null) ?? []) {
    const c = unwrapRelation(row.countries)?.slug?.toLowerCase();
    const b = unwrapRelation(row.bonus_types)?.slug?.toLowerCase();
    if (c && b) activeBonusKeys.add(`${c}:${b}`);
  }

  const casinos = ((casinoRows as CasinoSitemapRow[] | null) ?? []).filter(
    (c) => c.affiliate_status?.toLowerCase() !== "paused"
  );

  const latestCasinoDate = casinos[0]?.updated_at
    ? new Date(casinos[0].updated_at)
    : new Date("2026-12-09T00:00:00Z");

  const rows = (guideRows as SitemapRow[] | null) ?? [];
  const countryHubs = new Map<string, Date>();
  const paymentHubs = new Map<string, Date>();
  const dynamicRoutes: MetadataRoute.Sitemap = [];

  for (const row of rows) {
    const country = unwrapRelation(row.countries)?.slug?.toLowerCase();
    const payment = unwrapRelation(row.payment_methods)?.slug?.toLowerCase();
    const game = unwrapRelation(row.game_types)?.slug?.toLowerCase();
    const bonus = unwrapRelation(row.bonus_types)?.slug?.toLowerCase();

    if (!country || !payment || !game || !bonus) continue;

    const rowDate = row.published_at ? new Date(row.published_at) : latestCasinoDate;
    const effectiveDate = rowDate > latestCasinoDate ? rowDate : latestCasinoDate;

    const prevCountryDate = countryHubs.get(country);
    if (!prevCountryDate || effectiveDate > prevCountryDate) {
      countryHubs.set(country, effectiveDate);
    }

    const paymentKey = `${country}/${payment}`;
    const prevPaymentDate = paymentHubs.get(paymentKey);
    if (!prevPaymentDate || effectiveDate > prevPaymentDate) {
      paymentHubs.set(paymentKey, effectiveDate);
    }

    // No enviar URLs marcadas con noindex (sin-deposito sin ofertas activas) al sitemap
    if (bonus === "sin-deposito" && !activeBonusKeys.has(`${country}:${bonus}`)) {
      continue;
    }

    dynamicRoutes.push({
      url: `${SITE_URL}${buildCanonicalPath(country, payment, game, bonus)}`,
      lastModified: effectiveDate,
      changeFrequency: "weekly",
      priority: 0.8,
    });
  }

  const hubRoutes: MetadataRoute.Sitemap = [
    ...Array.from(countryHubs.entries()).map(([country, lastMod]) => ({
      url: `${SITE_URL}${buildCanonicalPath(country)}`,
      lastModified: lastMod,
      changeFrequency: "daily" as const,
      priority: 0.9,
    })),
    ...Array.from(paymentHubs.entries()).map(([key, lastMod]) => {
      const [country, payment] = key.split("/");
      return {
        url: `${SITE_URL}${buildCanonicalPath(country, payment)}`,
        lastModified: lastMod,
        changeFrequency: "daily" as const,
        priority: 0.85,
      };
    }),
  ];

  const casinoReviewRoutes: MetadataRoute.Sitemap = [
    {
      url: `${SITE_URL}/casinos`,
      lastModified: latestCasinoDate,
      changeFrequency: "daily",
      priority: 0.9,
    },
    ...casinos.map((casino) => ({
      url: `${SITE_URL}${buildCanonicalPath("casinos", casino.slug)}`,
      lastModified: casino.updated_at ? new Date(casino.updated_at) : latestCasinoDate,
      changeFrequency: "weekly" as const,
      priority: 0.85,
    })),
    ...getCanonicalComparePairs(casinos.map((c) => c.slug)).map((pair) => ({
      url: `${SITE_URL}${buildCanonicalPath("casinos", "comparar", pair.pairSlug)}`,
      lastModified: latestCasinoDate,
      changeFrequency: "weekly" as const,
      priority: 0.75,
    })),
  ];

  const staticTrustRoutes: MetadataRoute.Sitemap = [
    "/metodologia",
    "/juego-responsable",
    "/politica-privacidad",
    "/terminos",
    "/contacto",
  ].map((path) => ({
    url: `${SITE_URL}${path}`,
    lastModified: latestCasinoDate,
    changeFrequency: "monthly",
    priority: 0.4,
  }));

  return [
    {
      url: SITE_URL,
      lastModified: latestCasinoDate,
      changeFrequency: "daily",
      priority: 1,
    },
    ...hubRoutes,
    ...casinoReviewRoutes,
    ...dynamicRoutes,
    ...staticTrustRoutes,
  ];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return getSitemapEntries();
}
