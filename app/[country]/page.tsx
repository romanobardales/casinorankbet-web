import { Suspense } from "react";
import { cacheLife, cacheTag } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { supabase } from "@/lib/supabase";
import {
  SITE_NAME,
  SITE_URL,
  buildCanonicalPath,
  formatSlugLabel,
  getCountryHreflang,
  getCountryOgLocale,
  unwrapRelation,
} from "@/lib/site";
import { formatCLP, getEnrichedCasinosForGuide } from "@/lib/casinos";
import {
  CasinoAvatar,
  PaymentBadge,
  ScorePill,
  TrustStrip,
} from "@/components/BrandBadges";
import JsonLd from "@/components/JsonLd";

type PageProps = {
  params: Promise<{ country: string }>;
};

type CountryHubData = {
  country: { slug: string; name: string };
  payments: Array<{ slug: string; name: string; guideCount: number }>;
  featuredGuides: Array<{
    href: string;
    h1_title: string;
    paymentName: string;
    gameName: string;
    bonusName: string;
  }>;
};

type GuideRow = {
  h1_title: string | null;
  countries: { slug: string; name: string } | { slug: string; name: string }[];
  payment_methods: { slug: string; name: string } | { slug: string; name: string }[];
  game_types: { slug: string; name: string } | { slug: string; name: string }[];
  bonus_types: { slug: string; name: string } | { slug: string; name: string }[];
};

async function getCountryHubData(countrySlug: string): Promise<CountryHubData | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("seo-guides", `country-hub:${countrySlug}`);

  const [{ data: countryRow }, { data: guidesRaw }] = await Promise.all([
    supabase
      .from("countries")
      .select("slug, name")
      .eq("slug", countrySlug)
      .maybeSingle(),
    supabase
      .from("seo_content")
      .select(`
        h1_title,
        countries!inner(slug, name),
        payment_methods!inner(slug, name),
        game_types!inner(slug, name),
        bonus_types!inner(slug, name)
      `)
      .eq("countries.slug", countrySlug)
      .limit(500),
  ]);

  if (!countryRow) return null;

  const paymentCounts = new Map<string, { slug: string; name: string; guideCount: number }>();
  const featuredGuides: CountryHubData["featuredGuides"] = [];

  for (const row of (guidesRaw as GuideRow[] | null) ?? []) {
    const payment = unwrapRelation(row.payment_methods);
    const game = unwrapRelation(row.game_types);
    const bonus = unwrapRelation(row.bonus_types);
    if (!payment?.slug || !game?.slug || !bonus?.slug) continue;

    const pSlug = payment.slug.toLowerCase();
    const pName = payment.name?.trim() || formatSlugLabel(pSlug);
    const existing = paymentCounts.get(pSlug);
    if (existing) {
      existing.guideCount += 1;
    } else {
      paymentCounts.set(pSlug, { slug: pSlug, name: pName, guideCount: 1 });
    }

    if (bonus.slug.toLowerCase() === "bienvenida") {
      featuredGuides.push({
        href: buildCanonicalPath(countryRow.slug, pSlug, game.slug, bonus.slug),
        h1_title:
          row.h1_title?.trim() ||
          `Casinos en ${countryRow.name} con ${pName} para ${game.name}`,
        paymentName: pName,
        gameName: game.name?.trim() || formatSlugLabel(game.slug),
        bonusName: bonus.name?.trim() || formatSlugLabel(bonus.slug),
      });
    }
  }

  return {
    country: {
      slug: countryRow.slug.toLowerCase(),
      name: countryRow.name?.trim() || formatSlugLabel(countryRow.slug),
    },
    payments: Array.from(paymentCounts.values()).sort((a, b) =>
      a.name.localeCompare(b.name, "es")
    ),
    featuredGuides: featuredGuides.sort((a, b) => a.href.localeCompare(b.href)),
  };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { country } = await params;
  const hub = await getCountryHubData(country.toLowerCase());
  if (!hub) notFound();

  const canonicalPath = buildCanonicalPath(hub.country.slug);
  const hreflang = getCountryHreflang(hub.country.slug);
  const ogLocale = getCountryOgLocale(hub.country.slug);
  const title = `Mejores Casinos Online en ${hub.country.name} (CLP) | ${SITE_NAME}`;
  const description = `Ranking cuantitativo de casinos online en ${hub.country.name}. Compara depósitos con WebPay, CuentaRUT, MACH, Tenpo, Khipu y USDT, tiempos reales de retiro en CLP y rollover verificado.`;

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
      type: "website",
      locale: ogLocale,
      siteName: SITE_NAME,
    },
  };
}

async function CountryHubContent({ params }: PageProps) {
  const { country } = await params;
  const countrySlug = country.toLowerCase();

  const [hub, casinoData] = await Promise.all([
    getCountryHubData(countrySlug),
    getEnrichedCasinosForGuide(countrySlug, null, "bienvenida"),
  ]);

  if (!hub) notFound();

  const canonicalPath = buildCanonicalPath(hub.country.slug);

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Inicio", item: SITE_URL },
      {
        "@type": "ListItem",
        position: 2,
        name: `Casinos en ${hub.country.name}`,
        item: `${SITE_URL}${canonicalPath}`,
      },
    ],
  };

  return (
    <div className="max-w-5xl mx-auto space-y-10">
      <JsonLd data={breadcrumbJsonLd} />

      <header className="space-y-4">
        <nav aria-label="Ruta de navegación" className="text-xs text-slate-400">
          <Link href="/" className="hover:text-white transition">
            Inicio
          </Link>{" "}
          <span className="text-slate-600">/</span>{" "}
          <span className="text-sky-400 font-semibold">{hub.country.name}</span>
        </nav>
        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white leading-tight">
          Mejores Casinos Online en {hub.country.name} (CLP)
        </h1>
        <p className="text-slate-400 text-base leading-relaxed max-w-3xl">
          Compara operadores internacionales verificados que aceptan jugadores de{" "}
          {hub.country.name}, evaluados por velocidad de retiro, pagos locales (WebPay, CuentaRUT,
          MACH, Tenpo, Khipu, USDT) y condiciones transparentes de bonos.
        </p>
        <TrustStrip />
      </header>

      <section aria-labelledby="hub-payments-heading" className="space-y-4">
        <h2 id="hub-payments-heading" className="text-xl font-extrabold text-white">
          Explora por método de pago en {hub.country.name}
        </h2>
        <div className="grid gap-3.5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {hub.payments.map((payment) => (
            <Link
              key={payment.slug}
              href={buildCanonicalPath(hub.country.slug, payment.slug)}
              className="surface-card group rounded-2xl hover:border-sky-400/45 p-5 transition flex flex-col justify-between gap-3"
            >
              <div className="space-y-2.5">
                <PaymentBadge slug={payment.slug} name={payment.name} />
                <h3 className="text-lg font-extrabold text-white group-hover:text-sky-200 transition">
                  Casinos con {payment.name}
                </h3>
                <p className="text-xs text-slate-400">
                  <span className="font-num text-slate-200 font-semibold">{payment.guideCount}</span>{" "}
                  guías verificadas de juegos y bonos.
                </p>
              </div>
              <span className="text-xs font-semibold text-sky-400">
                Ver comparativa {payment.name} →
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="hub-top-casinos" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="hub-top-casinos" className="text-2xl font-extrabold text-white">
            Ranking CasinoRank Score en {hub.country.name}
          </h2>
          <Link
            href="/metodologia"
            className="text-xs text-sky-400 hover:text-sky-300 font-medium"
          >
            Ver metodología →
          </Link>
        </div>

        <div className="space-y-3.5">
          {casinoData.casinos.map((casino, index) => {
            const outHref = `/out/${casino.slug}?from=${encodeURIComponent(canonicalPath)}&slot=hub_country_${index + 1}`;
            return (
              <div
                key={casino.slug}
                className={`rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-5 ${
                  index === 0 ? "surface-card-featured" : "surface-card"
                }`}
              >
                <div className="flex items-start gap-3.5 flex-1 min-w-0">
                  <CasinoAvatar slug={casino.slug} name={casino.name} size="md" />
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-extrabold text-white">
                        <Link
                          href={`/casinos/${casino.slug}`}
                          className="hover:text-sky-300 transition"
                        >
                          {index + 1}. {casino.name}
                        </Link>
                      </h3>
                      <ScorePill score={casino.casinoRankScore} />
                      {casino.licenseAuthority && (
                        <span className="text-[11px] text-slate-400 bg-white/[0.04] border border-white/[0.08] px-2 py-0.5 rounded">
                          {casino.licenseAuthority}
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-bold text-slate-100">{casino.bonusText}</p>
                    {casino.offer && (
                      <p className="text-xs text-slate-400">
                        Depósito mín.{" "}
                        <strong className="font-num text-slate-200">
                          {formatCLP(casino.offer.minDepositLocal)}
                        </strong>{" "}
                        · Rollover{" "}
                        <strong className="font-num text-slate-200">
                          {casino.offer.wageringMultiplier}x
                        </strong>
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-col items-stretch md:items-end gap-1.5 shrink-0 md:w-48">
                  <a
                    href={outHref}
                    target="_blank"
                    rel="nofollow sponsored noopener noreferrer"
                    className="cta-primary inline-flex items-center justify-center rounded-xl text-sm px-5 py-3 text-center"
                  >
                    Visitar {casino.name} →
                  </a>
                  <div className="flex items-center justify-between md:justify-end gap-3 text-[11px] text-slate-500">
                    <span>+18 · T&amp;C</span>
                    <Link
                      href={`/casinos/${casino.slug}`}
                      className="text-sky-400 hover:text-sky-300 font-semibold"
                    >
                      Reseña →
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {hub.featuredGuides.length > 0 && (
        <section aria-labelledby="hub-guides-heading" className="space-y-4">
          <h2 id="hub-guides-heading" className="text-xl font-extrabold text-white">
            Guías destacadas en {hub.country.name}
          </h2>
          <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {hub.featuredGuides.map((guide) => (
              <Link
                key={guide.href}
                href={guide.href}
                className="surface-card rounded-xl hover:border-sky-400/45 p-4 transition block"
              >
                <p className="text-[11px] uppercase tracking-wider text-sky-400 font-semibold mb-1">
                  {guide.paymentName} · {guide.gameName}
                </p>
                <p className="text-sm font-bold text-white leading-snug">{guide.h1_title}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function CountryHubPage({ params }: PageProps) {
  return (
    <main className="min-h-screen py-10 md:py-12 px-4">
      <Suspense
        fallback={
          <div className="max-w-5xl mx-auto text-slate-400">Cargando hub de país...</div>
        }
      >
        <CountryHubContent params={params} />
      </Suspense>
    </main>
  );
}
