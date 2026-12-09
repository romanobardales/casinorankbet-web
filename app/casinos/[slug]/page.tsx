import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { SITE_NAME, SITE_URL, buildCanonicalPath } from "@/lib/site";
import {
  buildCanonicalCompareSlug,
  formatCLP,
  getAllCasinoProfiles,
  getCasinoProfileBySlug,
} from "@/lib/casinos";
import {
  CasinoAvatar,
  PaymentBadge,
  ScorePill,
  TrustStrip,
} from "@/components/BrandBadges";
import RolloverCalculator from "@/components/RolloverCalculator";
import StickyMobileCta from "@/components/StickyMobileCta";
import JsonLd from "@/components/JsonLd";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const casino = await getCasinoProfileBySlug(slug, "chile");

  if (!casino) {
    notFound();
  }

  const canonicalPath = buildCanonicalPath("casinos", casino.slug);
  const title = `${casino.name}: Opiniones, Retiros en CLP y Licencia (2026) | ${SITE_NAME}`;
  const description = `Reseña independiente de ${casino.name} en Chile (Score ${casino.casinoRankScore.toFixed(1)}/10). Revisa su licencia ${casino.licenseAuthority ?? "internacional"}, tiempos reales de retiro, métodos de pago en CLP y rollover.`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalPath,
      languages: {
        "es-CL": canonicalPath,
      },
    },
    openGraph: {
      title,
      description,
      url: canonicalPath,
      type: "article",
      locale: "es_CL",
      siteName: SITE_NAME,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

function ScoreBar({ label, weight, value }: { label: string; weight: string; value: number }) {
  const pct = Math.min(100, Math.max(0, (value / 10) * 100));
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-slate-300 font-medium">
          {label} <span className="text-slate-500">({weight})</span>
        </span>
        <strong className="font-num text-white">{value.toFixed(1)} / 10</strong>
      </div>
      <div className="h-2 rounded-full bg-white/[0.08] overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-400"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

async function CasinoReviewContent({ params }: PageProps) {
  const { slug } = await params;
  const allProfiles = await getAllCasinoProfiles("chile");
  const casino = allProfiles.find((c) => c.slug === slug.toLowerCase()) ?? null;

  if (!casino) {
    notFound();
  }

  const others = allProfiles.filter((c) => c.slug !== casino.slug);
  const canonicalPath = buildCanonicalPath("casinos", casino.slug);
  const outHeroHref = `/out/${casino.slug}?from=${encodeURIComponent(canonicalPath)}&slot=review_hero`;
  const licenseFull = casino.licenseAuthority
    ? casino.licenseNumber
      ? `${casino.licenseAuthority} · Nº ${casino.licenseNumber}`
      : casino.licenseAuthority
    : "Licencia internacional verificable";

  const faqs = [
    {
      question: `¿Es confiable jugar en ${casino.name} desde Chile?`,
      answer: `${casino.name} opera para jugadores mayores de 18 años bajo licencia extranjera verificable (${licenseFull}). Mientras la regulación local chilena continúa en trámite, ningún operador cuenta con licencia local chilena; por eso evaluamos su historial de pagos y cumplimiento internacional.`,
    },
    {
      question: `¿Cuánto tarda en pagar ${casino.name} en Chile?`,
      answer: casino.fastestWithdrawalHours
        ? `Según el método elegido, los retiros verificados en ${casino.name} se procesan desde ~${casino.fastestWithdrawalHours} hora(s) tras completar la verificación de identidad (KYC).`
        : `Los retiros en ${casino.name} suelen procesarse entre 1 y 24 horas hábiles tras completar la verificación KYC.`,
    },
    {
      question: `¿Cuál es el depósito mínimo en ${casino.name} en CLP?`,
      answer: `Puedes comenzar desde ${formatCLP(casino.lowestMinDeposit ?? 5000)} usando sus métodos compatibles en Chile (${casino.paymentRoutes.map((p) => p.paymentName).join(", ") || "CLP y medios electrónicos"}).`,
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
          name: "Reseñas de Casinos",
          item: `${SITE_URL}/casinos`,
        },
        {
          "@type": "ListItem",
          position: 3,
          name: casino.name,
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
    <article className="max-w-4xl mx-auto space-y-10 overflow-x-clip pb-20 sm:pb-0">
      <JsonLd data={structuredData} />

      <nav
        aria-label="Ruta de navegación"
        className="text-xs text-slate-400 flex flex-wrap items-center gap-1.5"
      >
        <Link href="/" className="hover:text-white transition">
          Inicio
        </Link>
        <span className="text-slate-600">/</span>
        <Link href="/casinos" className="hover:text-white transition">
          Reseñas
        </Link>
        <span className="text-slate-600">/</span>
        <span className="text-sky-400 font-semibold">{casino.name}</span>
      </nav>

      {/* Hero de conversión */}
      <header className="surface-card-featured rounded-2xl p-6 md:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs uppercase tracking-wider font-bold text-sky-400">
            Reseña Verificada · Chile (CLP)
          </span>
          <ScorePill score={casino.casinoRankScore} />
        </div>

        <div className="flex items-start gap-4">
          <CasinoAvatar slug={casino.slug} name={casino.name} size="lg" />
          <div className="space-y-1.5 min-w-0">
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight">
              {casino.name}: Opiniones, Retiros en CLP y Bono
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">
              Licencia extranjera verificable:{" "}
              <strong className="text-slate-200">{licenseFull}</strong>
            </p>
          </div>
        </div>

        <TrustStrip />

        <div className="rounded-xl border border-white/[0.08] bg-[#070c17] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-[11px] uppercase tracking-wider text-sky-400 font-bold">
              Oferta destacada en Chile
            </p>
            <p className="text-base font-bold text-white">{casino.bonusText}</p>
            {casino.primaryOffer && (
              <p className="text-xs text-slate-400">
                Mín.{" "}
                <strong className="font-num text-slate-200">
                  {formatCLP(casino.primaryOffer.minDepositLocal)}
                </strong>{" "}
                · Rollover{" "}
                <strong className="font-num text-slate-200">
                  {casino.primaryOffer.wageringMultiplier}x
                </strong>
                {casino.primaryOffer.validDays ? ` · ${casino.primaryOffer.validDays} días` : ""}
              </p>
            )}
          </div>

          <div className="flex flex-col items-stretch md:items-end gap-1.5 shrink-0 md:w-52">
            <a
              href={outHeroHref}
              target="_blank"
              rel="nofollow sponsored noopener noreferrer"
              className="cta-primary inline-flex items-center justify-center rounded-xl text-sm px-6 py-3.5 text-center"
            >
              Ir a {casino.name} →
            </a>
            <span className="text-[11px] text-slate-500 text-center md:text-right">
              +18 · Aplican T&amp;C · Juego responsable
            </span>
          </div>
        </div>
      </header>

      {/* Desglose cuantitativo CasinoRank Score */}
      <section aria-labelledby="score-breakdown" className="surface-card rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="score-breakdown" className="text-xl font-extrabold text-white">
            Desglose del CasinoRank Score (
            <span className="font-num">{casino.casinoRankScore.toFixed(1)}/10</span>)
          </h2>
          <Link href="/metodologia" className="text-xs text-sky-400 hover:text-sky-300 font-medium">
            Cómo calculamos esta nota →
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <ScoreBar label="Velocidad de retiros" weight="30%" value={casino.ratingWithdrawal} />
          <ScoreBar label="Pagos locales CLP" weight="25%" value={casino.ratingPayments} />
          <ScoreBar label="Condiciones de bono" weight="25%" value={casino.ratingBonuses} />
          <ScoreBar label="Catálogo de juegos" weight="20%" value={casino.ratingGames} />
        </div>
      </section>

      {/* Pros y Contras honestos */}
      <section aria-labelledby="pros-cons" className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-emerald-400/25 bg-emerald-500/[0.05] p-5 space-y-3">
          <h2 id="pros-cons" className="text-lg font-bold text-emerald-300">
            Lo mejor de {casino.name}
          </h2>
          <ul className="space-y-2 text-sm text-slate-200">
            {casino.pros.map((pro) => (
              <li key={pro} className="flex items-start gap-2">
                <span className="text-emerald-400 font-bold shrink-0">✓</span>
                <span>{pro}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-rose-400/25 bg-rose-500/[0.05] p-5 space-y-3">
          <h2 className="text-lg font-bold text-rose-300">Puntos a tener en cuenta</h2>
          <ul className="space-y-2 text-sm text-slate-300">
            {casino.cons.map((con) => (
              <li key={con} className="flex items-start gap-2">
                <span className="text-rose-400 font-bold shrink-0">✕</span>
                <span>{con}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Matriz completa de Pagos y Retiros en Chile */}
      <section aria-labelledby="payment-matrix-heading" className="space-y-4">
        <h2 id="payment-matrix-heading" className="text-2xl font-extrabold text-white">
          Métodos de pago y retiro en {casino.name} (Chile · CLP)
        </h2>

        {casino.paymentRoutes.length > 0 ? (
          <div className="space-y-3">
            {casino.paymentRoutes.map((route) => (
              <div
                key={route.paymentSlug}
                className="surface-card rounded-xl p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <PaymentBadge
                    slug={route.paymentSlug}
                    name={route.paymentName}
                    href={`/chile/${route.paymentSlug}`}
                  />
                  <span className="text-xs text-slate-400">
                    Plazo retiro:{" "}
                    <strong className="font-num text-white">
                      {route.withdrawalEtaHours ? `~${route.withdrawalEtaHours}h` : "1–24h"}
                    </strong>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-slate-300">
                  <div>
                    <span className="text-slate-500 block text-[11px]">Depósito mín.</span>
                    <strong className="font-num text-white">
                      {formatCLP(route.minDepositLocal)}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[11px]">Retiro mín.</span>
                    <strong className="font-num text-white">
                      {formatCLP(route.minWithdrawalLocal)}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[11px]">Retiro directo</span>
                    <strong
                      className={route.supportsWithdrawal ? "text-emerald-400" : "text-amber-300"}
                    >
                      {route.supportsWithdrawal ? "✓ Sí (directo)" : "Transferencia / CuentaRUT"}
                    </strong>
                  </div>
                </div>

                {route.notes && (
                  <p className="text-xs text-slate-400 leading-relaxed border-t border-white/[0.05] pt-2">
                    {route.notes}
                  </p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-400">
            Verifica los métodos disponibles en CLP dentro del cajero de {casino.name}.
          </p>
        )}
      </section>

      {/* Calculadora de Rollover dedicada */}
      {casino.primaryOffer && (
        <RolloverCalculator
          offers={[
            {
              casinoSlug: casino.slug,
              casinoName: casino.name,
              headline: casino.primaryOffer.headline,
              matchPct: casino.primaryOffer.matchPct,
              maxBonusLocal: casino.primaryOffer.maxBonusLocal,
              minDepositLocal: casino.primaryOffer.minDepositLocal,
              wageringMultiplier: casino.primaryOffer.wageringMultiplier,
              validDays: casino.primaryOffer.validDays,
              gameContribution: casino.primaryOffer.gameContribution,
            },
          ]}
          gameSlug="tragamonedas"
          gameName="Tragamonedas (Slots)"
          paymentName={casino.paymentRoutes[0]?.paymentName ?? "CLP"}
          canonicalPath={canonicalPath}
        />
      )}

      {/* Comparar contra otros operadores */}
      {others.length > 0 && (
        <section
          aria-labelledby="compare-others"
          className="space-y-4 pt-6 border-t border-white/[0.08]"
        >
          <h2 id="compare-others" className="text-xl font-extrabold text-white">
            Compara {casino.name} cara a cara con alternativas en Chile
          </h2>
          <div className="grid gap-3 grid-cols-1 sm:grid-cols-2">
            {others.map((other) => {
              const pairSlug = buildCanonicalCompareSlug(casino.slug, other.slug);
              return (
                <Link
                  key={other.slug}
                  href={`/casinos/comparar/${pairSlug}`}
                  className="surface-card rounded-xl hover:border-sky-400/45 p-4 transition flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <CasinoAvatar slug={other.slug} name={other.name} size="sm" />
                    <div className="min-w-0">
                      <p className="text-[11px] uppercase tracking-wider text-sky-400 font-semibold">
                        Versus · Score {other.casinoRankScore.toFixed(1)}/10
                      </p>
                      <p className="text-sm font-bold text-white truncate">
                        {casino.name} vs {other.name}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs text-sky-400 font-semibold shrink-0">Ver →</span>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* FAQs visibles sincronizadas con FAQPage JSON-LD */}
      <section
        aria-labelledby="review-faq-heading"
        className="space-y-3 pt-6 border-t border-white/[0.08]"
      >
        <h2 id="review-faq-heading" className="text-xl font-extrabold text-white">
          Preguntas frecuentes sobre {casino.name} en Chile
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

      <StickyMobileCta
        casinoSlug={casino.slug}
        casinoName={casino.name}
        score={casino.casinoRankScore}
        headline={casino.bonusText}
        ctaLabel="Ir a la oferta →"
        canonicalPath={canonicalPath}
      />
    </article>
  );
}

export default function CasinoReviewPage({ params }: PageProps) {
  return (
    <main className="min-h-screen py-10 md:py-12 px-4">
      <Suspense
        fallback={
          <div className="max-w-4xl mx-auto text-slate-400">Cargando reseña...</div>
        }
      >
        <CasinoReviewContent params={params} />
      </Suspense>
    </main>
  );
}
