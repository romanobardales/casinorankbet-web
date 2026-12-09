import { Suspense } from "react";
import { cacheLife, cacheTag } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { supabase } from "@/lib/supabase";
import {
  SITE_NAME,
  buildCanonicalPath,
  formatSlugLabel,
  getCountryHreflang,
  getCountryOgLocale,
  unwrapRelation,
} from "@/lib/site";
import RelatedGuides from "@/components/RelatedGuides";

type PageProps = {
  params: Promise<{
    country: string;
    payment: string;
    game: string;
    bonus: string;
  }>;
};

type RelationEntity = {
  slug: string;
  name: string;
};

type RawSeoPage = {
  h1_title: string | null;
  body_html: string | null;
  countries: RelationEntity | RelationEntity[];
  payment_methods: RelationEntity | RelationEntity[];
  game_types: RelationEntity | RelationEntity[];
  bonus_types: RelationEntity | RelationEntity[];
};

type SeoPageData = {
  h1_title: string;
  body_html: string;
  country: RelationEntity;
  payment: RelationEntity;
  game: RelationEntity;
  bonus: RelationEntity;
};

type Casino = {
  slug: string;
  name: string;
  rating: number | null;
  bonus_text: string | null;
  highlights: string | null;
};

async function getSeoPage(
  country: string,
  payment: string,
  game: string,
  bonus: string
): Promise<SeoPageData | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("seo-guides", `seo-guide:${country}:${payment}:${game}:${bonus}`);

  const { data, error } = await supabase
    .from("seo_content")
    .select(`
      h1_title,
      body_html,
      countries!inner(slug, name),
      payment_methods!inner(slug, name),
      game_types!inner(slug, name),
      bonus_types!inner(slug, name)
    `)
    .eq("countries.slug", country)
    .eq("payment_methods.slug", payment)
    .eq("game_types.slug", game)
    .eq("bonus_types.slug", bonus)
    .single();

  if (error || !data) return null;

  const raw = data as RawSeoPage;
  const countryRel = unwrapRelation(raw.countries);
  const paymentRel = unwrapRelation(raw.payment_methods);
  const gameRel = unwrapRelation(raw.game_types);
  const bonusRel = unwrapRelation(raw.bonus_types);

  const resolvedCountry: RelationEntity = {
    slug: countryRel?.slug?.trim() || country,
    name: countryRel?.name?.trim() || formatSlugLabel(country),
  };
  const resolvedPayment: RelationEntity = {
    slug: paymentRel?.slug?.trim() || payment,
    name: paymentRel?.name?.trim() || formatSlugLabel(payment),
  };
  const resolvedGame: RelationEntity = {
    slug: gameRel?.slug?.trim() || game,
    name: gameRel?.name?.trim() || formatSlugLabel(game),
  };
  const resolvedBonus: RelationEntity = {
    slug: bonusRel?.slug?.trim() || bonus,
    name: bonusRel?.name?.trim() || formatSlugLabel(bonus),
  };

  const fallbackTitle = `Casinos en ${resolvedCountry.name} con ${resolvedPayment.name} para ${resolvedGame.name} (${resolvedBonus.name})`;

  return {
    h1_title: raw.h1_title?.trim() || fallbackTitle,
    body_html: raw.body_html ?? "",
    country: resolvedCountry,
    payment: resolvedPayment,
    game: resolvedGame,
    bonus: resolvedBonus,
  };
}

async function getTopCasinos(): Promise<Casino[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("casinos", "top-casinos");

  const { data } = await supabase
    .from("casinos")
    .select("slug, name, rating, bonus_text, highlights")
    .order("rating", { ascending: false })
    .limit(3);

  return (data as Casino[] | null) ?? [];
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const rawParams = await params;
  const country = rawParams.country.toLowerCase();
  const payment = rawParams.payment.toLowerCase();
  const game = rawParams.game.toLowerCase();
  const bonus = rawParams.bonus.toLowerCase();

  const page = await getSeoPage(country, payment, game, bonus);

  if (!page) {
    notFound();
  }

  const canonicalPath = buildCanonicalPath(
    page.country.slug,
    page.payment.slug,
    page.game.slug,
    page.bonus.slug
  );
  const hreflang = getCountryHreflang(page.country.slug);
  const ogLocale = getCountryOgLocale(page.country.slug);

  const bonusPhrase = page.bonus.name.toLowerCase().startsWith("bono")
    ? page.bonus.name
    : `bono ${page.bonus.name}`;

  const title = `${page.h1_title} | ${SITE_NAME}`;
  const description = `Compara casinos online en ${page.country.name} con ${page.payment.name} para ${page.game.name} y ${bonusPhrase}. Depósitos verificados, condiciones y licencias.`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalPath,
      languages: {
        [hreflang]: canonicalPath,
      },
    },
    openGraph: {
      title,
      description,
      url: canonicalPath,
      type: "article",
      locale: ogLocale,
      siteName: SITE_NAME,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

async function SeoArticle({ params }: PageProps) {
  const rawParams = await params;
  const country = rawParams.country.toLowerCase();
  const payment = rawParams.payment.toLowerCase();
  const game = rawParams.game.toLowerCase();
  const bonus = rawParams.bonus.toLowerCase();

  const [page, casinos] = await Promise.all([
    getSeoPage(country, payment, game, bonus),
    getTopCasinos(),
  ]);

  if (!page) {
    notFound();
  }

  return (
    <article className="max-w-3xl mx-auto overflow-x-clip">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs uppercase tracking-wider text-emerald-400 font-semibold">
          {page.country.name} · {page.payment.name} · {page.game.name}
        </div>
        <Link
          href="/"
          className="text-xs text-slate-400 hover:text-emerald-400 transition shrink-0"
        >
          ← Todas las guías
        </Link>
      </div>

      <h1 className="text-3xl md:text-4xl font-extrabold text-white mb-8 leading-tight">
        {page.h1_title}
      </h1>

      <section className="space-y-4 mb-10">
        {casinos.map((casino, index) => {
          const isTop = index === 0;
          const tags = casino.highlights
            ? casino.highlights
                .split(",")
                .map((tag) => tag.trim())
                .filter(Boolean)
            : ["Licencia verificada", "Pagos rápidos"];

          return (
            <div
              key={casino.slug}
              className={`relative rounded-2xl p-5 md:p-6 transition-all border ${
                isTop
                  ? "bg-slate-900/95 border-emerald-500/60 shadow-lg shadow-emerald-950/30"
                  : "bg-slate-900/70 border-slate-800 hover:border-slate-700"
              }`}
            >
              {isTop && (
                <span className="inline-block mb-3 px-3 py-1 text-xs font-bold uppercase tracking-wider text-slate-950 bg-emerald-400 rounded-full">
                  ★ #1 Recomendado
                </span>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                <div className="space-y-2.5 flex-1 min-w-0">
                  <div className="flex items-center gap-3 flex-wrap">
                    <h2 className="text-xl font-bold text-white">
                      {index + 1}. {casino.name}
                    </h2>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                      ★ {Number(casino.rating ?? 4.8).toFixed(1)} / 5
                    </span>
                  </div>

                  <p className="text-base font-semibold text-emerald-300">
                    {casino.bonus_text || "Bono de bienvenida exclusivo para nuevos jugadores"}
                  </p>

                  <div className="flex flex-wrap gap-2 pt-0.5">
                    {tags.map((tag) => (
                      <span
                        key={tag}
                        className="text-xs text-slate-300 bg-slate-800/90 border border-slate-700/80 px-2.5 py-1 rounded-md"
                      >
                        ✓ {tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col items-stretch sm:items-end gap-2 shrink-0">
                  <a
                    href={`/out/${casino.slug}`}
                    target="_blank"
                    rel="nofollow sponsored noopener noreferrer"
                    className="inline-flex items-center justify-center bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-sm px-6 py-3.5 rounded-xl transition-colors text-center"
                  >
                    Reclamar Bono →
                  </a>
                  <span className="text-[11px] text-slate-500 text-center sm:text-right">
                    +18 · Aplican T&amp;C · Juego responsable
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </section>

      <div
        className="text-slate-300 break-words [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-white [&_h2]:mt-8 [&_h2]:mb-3 [&_h3]:text-xl [&_h3]:font-semibold [&_h3]:text-emerald-300 [&_h3]:mt-6 [&_h3]:mb-2 [&_p]:mb-4 [&_p]:leading-relaxed [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-4 [&_li]:mb-2 [&_strong]:text-white [&_table]:block [&_table]:overflow-x-auto [&_table]:max-w-full"
        dangerouslySetInnerHTML={{ __html: page.body_html }}
      />

      <RelatedGuides
        countrySlug={page.country.slug}
        paymentSlug={page.payment.slug}
        paymentName={page.payment.name}
        gameSlug={page.game.slug}
        gameName={page.game.name}
        bonusSlug={page.bonus.slug}
      />
    </article>
  );
}

export default function DynamicSeoPage({ params }: PageProps) {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 py-12 px-4">
      <Suspense
        fallback={
          <div className="max-w-3xl mx-auto text-slate-400">Cargando guía...</div>
        }
      >
        <SeoArticle params={params} />
      </Suspense>
    </main>
  );
}
