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
import {
  formatCLP,
  getAllCasinoProfiles,
  getCanonicalComparePairs,
} from "@/lib/casinos";
import {
  CasinoAvatar,
  PaymentBadge,
  ScorePill,
  TrustStrip,
} from "@/components/BrandBadges";
import GuidesExplorer, { type GuideItem } from "@/components/GuidesExplorer";

export const metadata: Metadata = {
  title: `${SITE_NAME} | Comparador de Casinos Online, Pagos CLP y Bonos en Chile`,
  description:
    "Compara los mejores casinos online en Chile por método de pago (WebPay, CuentaRUT, MACH, Tenpo, Khipu, USDT), tiempos reales de retiro en CLP y rollover verificado.",
  alternates: {
    canonical: "/",
    languages: {
      "es-CL": "/",
    },
  },
  openGraph: {
    title: `${SITE_NAME} | Comparador de Casinos Online y Pagos CLP en Chile`,
    description:
      "Ranking cuantitativo de casinos online en Chile con licencias verificadas, ruta Depósito → Retiro y calculadora de rollover en CLP.",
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

    if (guide.bonusSlug === "bienvenida") {
      group.guides.push(guide);
    }
  }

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

  // Priorizar operadores con afiliación activa en el podio principal de portada
  const topPodium = [...casinoProfiles]
    .sort((a, b) => {
      const activeDiff =
        Number(b.affiliateStatus === "active") -
        Number(a.affiliateStatus === "active");
      if (activeDiff !== 0) return activeDiff;
      return b.casinoRankScore - a.casinoRankScore;
    })
    .slice(0, 3);

  return (
    <main className="min-h-screen py-10 md:py-14 px-4">
      <div className="max-w-5xl mx-auto space-y-12">
        {/* Hero Fintech / Autoridad */}
        <header className="space-y-5 max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/25 bg-sky-400/10 px-3 py-1 text-xs font-semibold text-sky-300">
            <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
            Ranking cuantitativo actualizado · Chile (CLP)
          </div>

          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-white leading-[1.1]">
            Compara casinos online en Chile con{" "}
            <span className="bg-gradient-to-r from-sky-300 via-teal-200 to-emerald-300 bg-clip-text text-transparent">
              pagos y retiros reales en CLP
            </span>
          </h1>

          <p className="text-slate-400 text-base sm:text-lg leading-relaxed">
            Auditamos tiempos reales de retiro hacia CuentaRUT, WebPay, MACH, Tenpo, Khipu y USDT,
            licencias extranjeras verificables y el rollover exacto por juego antes de que deposites.
          </p>

          <TrustStrip />
        </header>

        {/* Podio Top 3 Chile arriba del pliegue */}
        {topPodium.length > 0 && (
          <section aria-labelledby="home-podium-heading" className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 id="home-podium-heading" className="text-2xl font-extrabold text-white">
                  Top 3 Casinos Mejor Evaluados en Chile
                </h2>
                <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
                  Ordenados por velocidad de retiro, soporte local CLP y transparencia de bonos.
                </p>
              </div>
              <Link
                href="/casinos"
                className="text-xs font-semibold text-sky-400 hover:text-sky-300 transition"
              >
                Ver ranking completo ({casinoProfiles.length}) →
              </Link>
            </div>

            <div className="space-y-3.5">
              {topPodium.map((casino, index) => {
                const isFirst = index === 0;
                const outHref = `/out/${casino.slug}?from=${encodeURIComponent("/")}&slot=home_top_${index + 1}`;
                return (
                  <article
                    key={casino.slug}
                    className={`rounded-2xl p-5 md:p-6 transition-all ${
                      isFirst ? "surface-card-featured" : "surface-card"
                    }`}
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
                      <div className="flex items-start gap-3.5 flex-1 min-w-0">
                        <CasinoAvatar slug={casino.slug} name={casino.name} size="lg" />

                        <div className="space-y-2 flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            {isFirst && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider text-slate-950">
                                ★ #1 Recomendado
                              </span>
                            )}
                            <h3 className="text-lg sm:text-xl font-extrabold text-white">
                              <Link
                                href={`/casinos/${casino.slug}`}
                                className="hover:text-sky-300 transition"
                              >
                                {casino.name}
                              </Link>
                            </h3>
                            <ScorePill score={casino.casinoRankScore} />
                          </div>

                          <p className="text-sm sm:text-base font-bold text-slate-100 leading-snug">
                            {casino.bonusText}
                          </p>

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-400">
                            <span>
                              Mín.:{" "}
                              <strong className="font-num text-slate-200">
                                {formatCLP(casino.lowestMinDeposit)}
                              </strong>
                            </span>
                            <span>
                              Retiro:{" "}
                              <strong className="font-num text-slate-200">
                                {casino.fastestWithdrawalHours
                                  ? `~${casino.fastestWithdrawalHours}h`
                                  : "1–24h"}
                              </strong>
                            </span>
                            {casino.primaryOffer && (
                              <span>
                                Rollover:{" "}
                                <strong className="font-num text-slate-200">
                                  {casino.primaryOffer.wageringMultiplier}x
                                </strong>
                              </span>
                            )}
                            {casino.licenseAuthority && (
                              <span className="text-slate-400">
                                Lic. {casino.licenseAuthority}
                              </span>
                            )}
                          </div>

                          {casino.paymentRoutes.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {casino.paymentRoutes.slice(0, 4).map((route) => (
                                <PaymentBadge
                                  key={route.paymentSlug}
                                  slug={route.paymentSlug}
                                  name={route.paymentName}
                                  href={`/chile/${route.paymentSlug}`}
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-col items-stretch md:items-end gap-2 shrink-0 md:w-52">
                        <a
                          href={outHref}
                          target="_blank"
                          rel="nofollow sponsored noopener noreferrer"
                          className="cta-primary inline-flex items-center justify-center rounded-xl px-5 py-3.5 text-sm text-center"
                        >
                          {isFirst ? "Ir a la mejor oferta →" : `Visitar ${casino.name} →`}
                        </a>
                        <div className="flex items-center justify-between md:justify-end gap-3 text-[11px] text-slate-500">
                          <span>+18 · Aplican T&amp;C</span>
                          <Link
                            href={`/casinos/${casino.slug}`}
                            className="text-sky-400 hover:text-sky-300 font-semibold"
                          >
                            Ver reseña →
                          </Link>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* Hubs visuales por método de pago en Chile */}
        {featuredGroups.length > 0 && (
          <section aria-labelledby="featured-guides-heading" className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 id="featured-guides-heading" className="text-2xl font-extrabold text-white">
                  Elige tu método de pago en Chile
                </h2>
                <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
                  Guías directas con ruta Depósito → Retiro y mínimos verificados en CLP.
                </p>
              </div>
              <Link
                href="/chile"
                className="text-xs font-semibold text-sky-400 hover:text-sky-300 transition"
              >
                Hub completo Chile (CLP) →
              </Link>
            </div>

            <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
              {featuredGroups.map((group) => (
                <div
                  key={group.paymentSlug}
                  className="surface-card rounded-2xl p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <PaymentBadge
                        slug={group.paymentSlug}
                        name={group.paymentName}
                        href={buildCanonicalPath(group.countrySlug, group.paymentSlug)}
                      />
                      <Link
                        href={buildCanonicalPath(group.countrySlug, group.paymentSlug)}
                        className="text-[11px] font-semibold text-sky-400 hover:text-sky-300 transition"
                      >
                        Ver hub →
                      </Link>
                    </div>
                    <ul className="space-y-2">
                      {group.guides.map((guide) => (
                        <li key={guide.href}>
                          <Link
                            href={guide.href}
                            className="group flex items-center justify-between gap-2 text-xs sm:text-sm text-slate-300 hover:text-white transition-colors"
                          >
                            <span className="truncate">{guide.gameName}</span>
                            <span className="text-sky-400 shrink-0 text-xs group-hover:translate-x-0.5 transition-transform">
                              →
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Reseñas y comparativas cara a cara */}
        {casinoProfiles.length > 0 && (
          <section
            aria-labelledby="featured-reviews-heading"
            className="surface-card rounded-2xl p-5 md:p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 id="featured-reviews-heading" className="text-xl font-bold text-white">
                  Reseñas y comparativas cara a cara
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Compara operador contra operador antes de registrarte.
                </p>
              </div>
              <Link
                href="/casinos"
                className="text-xs font-semibold text-sky-400 hover:text-sky-300 transition"
              >
                Ver todas las reseñas →
              </Link>
            </div>

            <div className="grid gap-2.5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-5">
              {casinoProfiles.map((casino) => (
                <Link
                  key={casino.slug}
                  href={`/casinos/${casino.slug}`}
                  className="group rounded-xl border border-white/[0.07] bg-[#080d18] hover:border-sky-400/45 p-3 transition flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CasinoAvatar slug={casino.slug} name={casino.name} size="sm" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white group-hover:text-sky-300 truncate">
                        {casino.name.replace(" Chile", "").replace(" Casino", "")}
                      </p>
                      <p className="font-num text-[11px] font-bold text-amber-300">
                        ★ {casino.casinoRankScore.toFixed(1)}
                      </p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            {featuredVersus.length > 0 && (
              <div className="pt-3 border-t border-white/[0.06] flex flex-wrap items-center gap-2">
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
                      className="rounded-lg border border-white/10 bg-[#080d18] hover:border-sky-400/50 px-3 py-1 text-xs font-medium text-slate-300 hover:text-white transition"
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

        {/* Explorador completo de las 63 guías */}
        <GuidesExplorer guides={guides} />
      </div>
    </main>
  );
}
