import type { MetadataRoute } from "next";
import { supabase } from "@/lib/supabase";
import { SITE_URL, buildCanonicalPath, unwrapRelation } from "@/lib/site";

type SitemapRow = {
  countries: { slug: string } | { slug: string }[];
  payment_methods: { slug: string } | { slug: string }[];
  game_types: { slug: string } | { slug: string }[];
  bonus_types: { slug: string } | { slug: string }[];
};

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { data } = await supabase
    .from("seo_content")
    .select(`
      countries!inner(slug),
      payment_methods!inner(slug),
      game_types!inner(slug),
      bonus_types!inner(slug)
    `)
    .limit(500);

  const rows = (data as SitemapRow[] | null) ?? [];

  const dynamicRoutes: MetadataRoute.Sitemap = [];
  for (const row of rows) {
    const country = unwrapRelation(row.countries)?.slug;
    const payment = unwrapRelation(row.payment_methods)?.slug;
    const game = unwrapRelation(row.game_types)?.slug;
    const bonus = unwrapRelation(row.bonus_types)?.slug;

    if (!country || !payment || !game || !bonus) continue;

    dynamicRoutes.push({
      url: `${SITE_URL}${buildCanonicalPath(country, payment, game, bonus)}`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    });
  }

  return [
    {
      url: SITE_URL,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1,
    },
    ...dynamicRoutes,
  ];
}
