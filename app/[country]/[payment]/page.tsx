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
import StickyMobileCta from "@/components/StickyMobileCta";
import JsonLd from "@/components/JsonLd";

type PageProps = {
  params: Promise<{
    country: string;
    payment: string;
  }>;
};

type PaymentHubGuide = {
  href: string;
  h1_title: string;
  gameSlug: string;
  gameName: string;
  bonusSlug: string;
  bonusName: string;
};

type PaymentHubData = {
  country: { slug: string; name: string };
  payment: { slug: string; name: string };
  guides: PaymentHubGuide[];
};

type GuideRow = {
  h1_title: string | null;
  countries: { slug: string; name: string } | { slug: string; name: string }[];
  payment_methods: { slug: string; name: string } | { slug: string; name: string }[];
  game_types: { slug: string; name: string } | { slug: string; name: string }[];
  bonus_types: { slug: string; name: string } | { slug: string; name: string }[];
};

async function getPaymentHubData(
  countrySlug: string,
  paymentSlug: string
): Promise<PaymentHubData | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("seo-guides", `payment-hub:${countrySlug}:${paymentSlug}`);

  const [{ data: countryRow }, { data: paymentRow }, { data: guidesRaw }] =
    await Promise.all([
      supabase
        .from("countries")
        .select("slug, name")
        .eq("slug", countrySlug)
        .maybeSingle(),
      supabase
        .from("payment_methods")
        .select("slug, name")
        .eq("slug", paymentSlug)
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
        .eq("payment_methods.slug", paymentSlug)
        .limit(200),
    ]);

  if (!countryRow || !paymentRow) return null;

  const guides: PaymentHubGuide[] = [];
  for (const row of (guidesRaw as GuideRow[] | null) ?? []) {
    const game = unwrapRelation(row.game_types);
    const bonus = unwrapRelation(row.bonus_types);
    if (!game?.slug || !bonus?.slug) continue;

    guides.push({
      href: buildCanonicalPath(countryRow.slug, paymentRow.slug, game.slug, bonus.slug),
      h1_title:
        row.h1_title?.trim() ||
        `Casinos con ${paymentRow.name} para ${game.name} (${bonus.name})`,
      gameSlug: game.slug.toLowerCase(),
      gameName: game.name?.trim() || formatSlugLabel(game.slug),
      bonusSlug: bonus.slug.toLowerCase(),
      bonusName: bonus.name?.trim() || formatSlugLabel(bonus.slug),
    });
  }

  return {
    country: {
      slug: countryRow.slug.toLowerCase(),
      name: countryRow.name?.trim() || formatSlugLabel(countryRow.slug),
    },
    payment: {
      slug: paymentRow.slug.toLowerCase(),
      name: paymentRow.name?.trim() || formatSlugLabel(paymentRow.slug),
    },
    guides: guides.sort((a, b) => a.href.localeCompare(b.href)),
  };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const raw = await params;
  const hub = await getPaymentHubData(
    raw.country.toLowerCase(),
    raw.payment.toLowerCase()
  );
  if (!hub) notFound();

  const canonicalPath = buildCanonicalPath(hub.country.slug, hub.payment.slug);
  const hreflang = getCountryHreflang(hub.country.slug);
  const ogLocale = getCountryOgLocale(hub.country.slug);
  const title = `Mejores Casinos con ${hub.payment.name} en ${hub.country.name} | ${SITE_NAME}`;
  const description = `Compara casinos online que aceptan ${hub.payment.name} en ${hub.country.name}. Depósitos mínimos en CLP, ruta real de retiro, tiempos de acreditación y bonos verificados.`;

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

async function PaymentHubContent({ params }: PageProps) {
  const raw = await params;
  const countrySlug = raw.country.toLowerCase();
  const paymentSlug = raw.payment.toLowerCase();

  const [hub, casinoData] = await Promise.all([
    getPaymentHubData(countrySlug, paymentSlug),
    getEnrichedCasinosForGuide(countrySlug, paymentSlug, "bienvenida"),
  ]);

  if (!hub) notFound();

  const countryHubPath = buildCanonicalPath(hub.country.slug);
  const canonicalPath = buildCanonicalPath(hub.country.slug, hub.payment.slug);
  const compatibleCasinos = casinoData.casinos.filter((c) => c.supportsRequestedPayment);
  const shownCasinos = compatibleCasinos.length > 0 ? compatibleCasinos : casinoData.casinos;
  const winnerCasino = shownCasinos[0] ?? null;

  const faqs = [
    {
      question: `¿Qué casinos online aceptan ${hub.payment.name} en ${hub.country.name}?`,
      answer: `Los operadores mejor evaluados compatibles con ${hub.payment.name} en ${hub.country.name} son ${shownCasinos.map((c) => c.name).join(", ")}, todos con licencia internacional verificable y límites claros en CLP.`,
    },
    {
      question: `¿Se puede depositar y retirar con ${hub.payment.name}?`,
      answer: shownCasinos.some((c) => c.paymentRoute?.supportsWithdrawal)
        ? `Sí, existen operadores en esta comparativa que permiten depósito y retiro directo con ${hub.payment.name}, con plazos estimados desde ${Math.min(...shownCasinos.map((c) => c.paymentRoute?.withdrawalEtaHours ?? 24))} hora(s).`
        : `${hub.payment.name} funciona de forma instantánea para depósitos en CLP. Los retiros de ganancias se procesan normalmente mediante transferencia bancaria local o CuentaRUT en 1 a 24 horas.`,
    },
  ];

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Inicio", item: SITE_URL },
        {
          "@type": "ListItem",
          position: 2,
          name: hub.country.name,
          item: `${SITE_URL}${countryHubPath}`,
        },
        {
          "@type": "ListItem",
          position: 3,
          name: `Casinos con ${hub.payment.name}`,
          item: `${SITE_URL}${canonicalPath}`,
        },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: faq.answer,
        },
      })),
    },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-10 pb-20 sm:pb-0">
      <JsonLd data={structuredData} />

      <header className="space-y-4">
        <nav aria-label="Ruta de navegación" className="text-xs text-slate-400">
          <Link href="/" className="hover:text-white transition">
            Inicio
          </Link>{" "}
          <span className="text-slate-600">/</span>{" "}
          <Link href={countryHubPath} className="hover:text-white transition">
            {hub.country.name}
          </Link>{" "}
          <span className="text-slate-600">/</span>{" "}
          <span className="text-sky-400 font-semibold">{hub.payment.name}</span>
        </nav>

        <div>
          <PaymentBadge slug={hub.payment.slug} name={hub.payment.name} />
        </div>

        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white leading-tight">
          Mejores Casinos con {hub.payment.name} en {hub.country.name}
        </h1>
        <p className="text-slate-400 text-base leading-relaxed">
          Comparativa enfocada en depósitos con{" "}
          <strong className="text-slate-200">{hub.payment.name}</strong>, ruta real de retiro en
          pesos chilenos (CLP) y bonos con condiciones verificadas.
        </p>
        <TrustStrip />
      </header>

      <section aria-labelledby="payment-casinos-heading" className="space-y-4">
        <h2 id="payment-casinos-heading" className="text-2xl font-extrabold text-white">
          Operadores compatibles con {hub.payment.name}
        </h2>

        <div className="space-y-4">
          {shownCasinos.map((casino, index) => {
            const outHref = `/out/${casino.slug}?from=${encodeURIComponent(canonicalPath)}&slot=hub_payment_${index + 1}`;
            return (
              <div
                key={casino.slug}
                className={`rounded-2xl p-5 space-y-4 ${
                  index === 0 ? "surface-card-featured" : "surface-card"
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <CasinoAvatar slug={casino.slug} name={casino.name} size="md" />
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        {index === 0 && (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase bg-amber-400 text-slate-950">
                            ★ #1 {hub.payment.name}
                          </span>
                        )}
                        <h3 className="text-xl font-extrabold text-white">
                          <Link
                            href={`/casinos/${casino.slug}`}
                            className="hover:text-sky-300 transition"
                          >
                            {index + 1}. {casino.name}
                          </Link>
                        </h3>
                        <ScorePill score={casino.casinoRankScore} />
                      </div>
                      <p className="text-sm font-bold text-slate-100">{casino.bonusText}</p>
                      {casino.licenseAuthority && (
                        <p className="text-[11px] text-slate-400">
                          Licencia: {casino.licenseAuthority}
                          {casino.licenseNumber ? ` (${casino.licenseNumber})` : ""}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col items-stretch md:items-end gap-1.5 shrink-0 md:w-52">
                    <a
                      href={outHref}
                      target="_blank"
                      rel="nofollow sponsored noopener noreferrer"
                      className="cta-primary inline-flex items-center justify-center rounded-xl text-sm px-5 py-3 text-center"
                    >
                      Depositar con {hub.payment.name} →
                    </a>
                    <div className="flex items-center justify-between md:justify-end gap-3 text-[11px] text-slate-500">
                      <span>+18 · Aplican T&amp;C</span>
                      <Link
                        href={`/casinos/${casino.slug}`}
                        className="text-sky-400 hover:text-sky-300 font-semibold"
                      >
                        Reseña →
                      </Link>
                    </div>
                  </div>
                </div>

                {casino.paymentRoute && (
                  <div className="rounded-xl border border-white/[0.08] bg-[#070c17] p-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                    <div>
                      <span className="text-slate-500 block text-[11px]">Depósito mínimo</span>
                      <strong className="font-num text-white">
                        {formatCLP(casino.paymentRoute.minDepositLocal)}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[11px]">Retiro directo</span>
                      <strong
                        className={
                          casino.paymentRoute.supportsWithdrawal
                            ? "text-emerald-400"
                            : "text-amber-300"
                        }
                      >
                        {casino.paymentRoute.supportsWithdrawal
                          ? "✓ Sí (directo)"
                          : "Transferencia / CuentaRUT"}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[11px]">Plazo estimado</span>
                      <strong className="font-num text-white">
                        {casino.paymentRoute.withdrawalEtaHours
                          ? `~${casino.paymentRoute.withdrawalEtaHours}h`
                          : "1–24h"}
                      </strong>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="payment-guides-heading" className="space-y-4">
        <h2 id="payment-guides-heading" className="text-xl font-extrabold text-white">
          Guías por juego y bono con {hub.payment.name}
        </h2>
        <div className="grid gap-3 grid-cols-1 sm:grid-cols-2">
          {hub.guides.map((guide) => (
            <Link
              key={guide.href}
              href={guide.href}
              className="surface-card rounded-xl hover:border-sky-400/45 p-4 transition flex flex-col justify-between gap-2"
            >
              <div>
                <p className="text-[11px] uppercase tracking-wider text-sky-400 font-semibold mb-1">
                  {guide.gameName} · {guide.bonusName}
                </p>
                <p className="text-sm font-bold text-white leading-snug">{guide.h1_title}</p>
              </div>
              <span className="text-xs text-sky-400 font-semibold">Ver guía →</span>
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="payment-faq-heading" className="space-y-3 pt-6 border-t border-white/[0.08]">
        <h2 id="payment-faq-heading" className="text-xl font-extrabold text-white">
          Preguntas frecuentes sobre {hub.payment.name}
        </h2>
        {faqs.map((faq) => (
          <details key={faq.question} className="surface-card group rounded-xl p-4">
            <summary className="cursor-pointer list-none font-semibold text-sm text-white flex items-center justify-between gap-3">
              <span>{faq.question}</span>
              <span className="text-sky-400 text-lg leading-none group-open:rotate-45 transition-transform">
                +
              </span>
            </summary>
            <p className="mt-2.5 text-sm text-slate-300 leading-relaxed">{faq.answer}</p>
          </details>
        ))}
      </section>

      {winnerCasino && (
        <StickyMobileCta
          casinoSlug={winnerCasino.slug}
          casinoName={winnerCasino.name}
          score={winnerCasino.casinoRankScore}
          headline={winnerCasino.bonusText}
          ctaLabel={`Usar ${hub.payment.name} →`}
          canonicalPath={canonicalPath}
        />
      )}
    </div>
  );
}

export default function PaymentHubPage({ params }: PageProps) {
  return (
    <main className="min-h-screen py-10 md:py-12 px-4">
      <Suspense
        fallback={
          <div className="max-w-4xl mx-auto text-slate-400">Cargando hub de pago...</div>
        }
      >
        <PaymentHubContent params={params} />
      </Suspense>
    </main>
  );
}
