import { cacheLife, cacheTag } from "next/cache";
import Link from "next/link";
import type { Metadata } from "next";
import { supabase } from "@/lib/supabase";
import {
  SITE_NAME,
  buildCanonicalPath,
  formatSlugLabel,
  unwrapRelation,
} from "@/lib/site";
import { getAllCasinoProfiles, getCanonicalComparePairs } from "@/lib/casinos";
import GuidesExplorer, { type GuideItem } from "@/components/GuidesExplorer";

export const metadata: Metadata = {
  title: `${SITE_NAME} | Guías de Casinos, Bonos y Pagos Verificados en Chile`,
  description:
    "Compara los mejores casinos online en Chile por método de pago (WebPay, CuentaRUT, MACH, Tenpo, Khipu, USDT), juego y tipo de bono. Reseñas, calculadora de rollover y enlaces verificados.",
  alternates: {
    canonical: "/",
    languages: {
      "es-CL": "/",
    },
  },
  openGraph: {
    title: `${SITE_NAME} | Guías de Casinos, Bonos y Pagos Verificados en Chile`,
    description:
      "Compara casinos online en Chile por método de pago, juego y tipo de bono con condiciones verificadas.",
    url: "/",
    type: "website",
    locale: "es_CL",
    siteName: SITE_NAME,
  },
};

type RelationEntity = {
  slug: string;
  name: string;
};

type SeoGuide = {
  h1_title: string | null;
  countries: RelationEntity | RelationEntity[];
  payment_methods: RelationEntity | RelationEntity[];
  game_types: RelationEntity | RelationEntity[];
  bonus_types: RelationEntity | RelationEntity[];
};

type FeaturedPaymentGroup = {
  countrySlug: string;
  paymentSlug: string;
  paymentName: string;
  guides: GuideItem[];
};

async function getAllGuides(): Promise<GuideItem[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("seo-guides");

  const { data } = await supabase
    .from("seo_content")
    .select(`
      h1_title,
      countries!inner(slug, name),
      payment_methods!inner(slug, name),
      game_types!inner(slug, name),
      bonus_types!inner(slug, name)
    `)
    .limit(500);

  const raw = (data as SeoGuide[] | null) ?? [];

  const items: GuideItem[] = [];
  for (const guide of raw) {
    const country = unwrapRelation(guide.countries);
    const payment = unwrapRelation(guide.payment_methods);
    const game = unwrapRelation(guide.game_types);
    const bonus = unwrapRelation(guide.bonus_types);

    if (!country?.slug || !payment?.slug || !game?.slug || !bonus?.slug) {
      continue;
    }

    const countryName = country.name?.trim() || formatSlugLabel(country.slug);
    const paymentName = payment.name?.trim() || formatSlugLabel(payment.slug);
    const gameName = game.name?.trim() || formatSlugLabel(game.slug);
    const bonusName = bonus.name?.trim() || formatSlugLabel(bonus.slug);

    items.push({
      href: buildCanonicalPath(country.slug, payment.slug, game.slug, bonus.slug),
      h1_title:
        guide.h1_title?.trim() ||
        `Casinos en ${countryName} con ${paymentName} para ${gameName} (${bonusName})`,
      countrySlug: country.slug.toLowerCase(),
      countryName,
      paymentSlug: payment.slug.toLowerCase(),
      paymentName,
      gameSlug: game.slug.toLowerCase(),
      gameName,
      bonusSlug: bonus.slug.toLowerCase(),
      bonusName,
    });
  }

  return items.sort((a, b) => a.href.localeCompare(b.href));
}

function getFeaturedGroups(guides: GuideItem[]): FeaturedPaymentGroup[] {
  const byPayment = new Map<string, FeaturedPaymentGroup>();

  for (const guide of guides) {
    let group = byPayment.get(guide.paymentSlug);
    if (!group) {
      group = {
        countrySlug: guide.countrySlug,
        paymentSlug: guide.paymentSlug,
        paymentName: guide.paymentName,
        guides: [],
      };
      byPayment.set(guide.paymentSlug, group);
    }

    // Priorizar las guías principales de bono de bienvenida por cada juego dentro del método de pago
    if (guide.bonusSlug === "bienvenida") {
      group.guides.push(guide);
    }
  }

  // Fallback si algún método de pago no tuviera bono "bienvenida"
  for (const group of byPayment.values()) {
    if (group.guides.length === 0) {
      group.guides = guides
        .filter((g) => g.paymentSlug === group.paymentSlug)
        .slice(0, 4);
    } else {
      group.guides = group.guides.slice(0, 4);
    }
  }

  return Array.from(byPayment.values()).sort((a, b) =>
    a.paymentName.localeCompare(b.paymentName, "es")
  );
}

export default async function HomePage() {
  const [guides, casinoProfiles] = await Promise.all([
    getAllGuides(),
    getAllCasinoProfiles("chile"),
  ]);
  const featuredGroups = getFeaturedGroups(guides);
  const profilesBySlug = new Map(casinoProfiles.map((c) => [c.slug, c]));
  const featuredVersus = getCanonicalComparePairs(
    casinoProfiles.map((c) => c.slug)
  ).slice(0, 4);

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <header className="mb-10">
          <p className="text-xs uppercase tracking-widest text-emerald-400 font-semibold mb-2">
            Comparador actualizado · Chile (CLP)
          </p>
          <h1 className="text-4xl md:text-5xl font-extrabold text-white mb-4 leading-tight">
            Guías de Casinos y Bonos Verificados
          </h1>
          <p className="text-slate-400 text-lg">
            Filtra por método de pago (WebPay, CuentaRUT, MACH, Tenpo, Khipu, USDT), juego y tipo
            de bono para encontrar plataformas verificadas con condiciones transparentes en CLP.
          </p>
        </header>

        {casinoProfiles.length > 0 && (
          <section
            aria-labelledby="featured-reviews-heading"
            className="mb-8 bg-slate-900/50 border border-slate-800 rounded-2xl p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2
                  id="featured-reviews-heading"
                  className="text-lg font-bold text-white"
                >
                  Reseñas y comparativas cara a cara en Chile
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Licencias verificables, tiempos reales de retiro en CLP y CasinoRank Score.
                </p>
              </div>
              <Link
                href="/casinos"
                className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition"
              >
                Ver todas las reseñas →
              </Link>
            </div>

            <div className="grid gap-2.5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
              {casinoProfiles.map((casino) => (
                <Link
                  key={casino.slug}
                  href={`/casinos/${casino.slug}`}
                  className="group rounded-xl border border-slate-800 bg-slate-950/70 hover:border-emerald-500/60 p-3.5 transition flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white group-hover:text-emerald-300 truncate">
                      {casino.name}
                    </p>
                    <p className="text-[11px] text-slate-400 truncate">
                      {casino.licenseAuthority ?? "Licencia internacional"}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded text-xs font-extrabold bg-amber-500/15 text-amber-300 border border-amber-500/30 shrink-0">
                    {casino.casinoRankScore.toFixed(1)}
                  </span>
                </Link>
              ))}
            </div>

            {featuredVersus.length > 0 && (
              <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center gap-2">
                <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold mr-1">
                  Versus populares:
                </span>
                {featuredVersus.map((pair) => {
                  const left = profilesBySlug.get(pair.leftSlug);
                  const right = profilesBySlug.get(pair.rightSlug);
                  if (!left || !right) return null;
                  return (
                    <Link
                      key={pair.pairSlug}
                      href={`/casinos/comparar/${pair.pairSlug}`}
                      className="rounded-lg border border-slate-800 bg-slate-950/80 hover:border-emerald-500/60 px-2.5 py-1 text-xs font-medium text-slate-300 hover:text-emerald-300 transition"
                    >
                      {left.name.replace(" Chile", "").replace(" Casino", "")} vs{" "}
                      {right.name.replace(" Chile", "").replace(" Casino", "")}
                    </Link>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {featuredGroups.length > 0 && (
          <section
            aria-labelledby="featured-guides-heading"
            className="mb-10 bg-slate-900/50 border border-slate-800 rounded-2xl p-5"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2
                  id="featured-guides-heading"
                  className="text-lg font-bold text-white"
                >
                  Guías principales por método de pago
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Acceso directo a los hubs de pago y comparativas más consultadas en Chile.
                </p>
              </div>
              <Link
                href="/chile"
                className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition"
              >
                Ver Ranking Chile (CLP) →
              </Link>
            </div>

            <div className="grid gap-4 grid-cols-1 md:grid-cols-3">
              {featuredGroups.map((group) => (
                <div
                  key={group.paymentSlug}
                  className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-4"
                >
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <Link
                      href={buildCanonicalPath(group.countrySlug, group.paymentSlug)}
                      className="text-xs uppercase tracking-wider text-emerald-400 hover:text-emerald-300 font-bold transition"
                    >
                      {group.paymentName}
                    </Link>
                    <Link
                      href={buildCanonicalPath(group.countrySlug, group.paymentSlug)}
                      className="text-[11px] text-slate-400 hover:text-emerald-300 transition"
                    >
                      Ver hub →
                    </Link>
                  </div>
                  <ul className="space-y-2">
                    {group.guides.map((guide) => (
                      <li key={guide.href}>
                        <Link
                          href={guide.href}
                          className="group flex items-center justify-between gap-2 text-sm text-slate-200 hover:text-emerald-300 transition-colors"
                        >
                          <span className="truncate">
                            {guide.gameName} · {guide.bonusName}
                          </span>
                          <span className="text-emerald-400 shrink-0 text-xs group-hover:translate-x-0.5 transition-transform">
                            →
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        )}

        <GuidesExplorer guides={guides} />
      </div>
    </main>
  );
}
