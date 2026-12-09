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
import RelatedGuides from "@/components/RelatedGuides";
import RolloverCalculator, {
  type CalculatorOfferOption,
} from "@/components/RolloverCalculator";
import StickyMobileCta from "@/components/StickyMobileCta";
import JsonLd from "@/components/JsonLd";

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
    slug: (countryRel?.slug?.trim() || country).toLowerCase(),
    name: countryRel?.name?.trim() || formatSlugLabel(country),
  };
  const resolvedPayment: RelationEntity = {
    slug: (paymentRel?.slug?.trim() || payment).toLowerCase(),
    name: paymentRel?.name?.trim() || formatSlugLabel(payment),
  };
  const resolvedGame: RelationEntity = {
    slug: (gameRel?.slug?.trim() || game).toLowerCase(),
    name: gameRel?.name?.trim() || formatSlugLabel(game),
  };
  const resolvedBonus: RelationEntity = {
    slug: (bonusRel?.slug?.trim() || bonus).toLowerCase(),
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

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const rawParams = await params;
  const country = rawParams.country.toLowerCase();
  const payment = rawParams.payment.toLowerCase();
  const game = rawParams.game.toLowerCase();
  const bonus = rawParams.bonus.toLowerCase();

  const [page, casinoData] = await Promise.all([
    getSeoPage(country, payment, game, bonus),
    getEnrichedCasinosForGuide(country, payment, bonus),
  ]);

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

  const isEmptyNoDeposit =
    page.bonus.slug === "sin-deposito" && casinoData.exactBonusOfferCount === 0;

  const bonusPhrase = page.bonus.name.toLowerCase().startsWith("bono")
    ? page.bonus.name
    : `bono ${page.bonus.name}`;

  const title = `${page.h1_title} | ${SITE_NAME}`;
  const description = isEmptyNoDeposit
    ? `Estado real del bono sin depósito en ${page.country.name} con ${page.payment.name} para ${page.game.name}. Alternativas verificadas desde $5.000 CLP y ruta de retiro.`
    : `Compara casinos online en ${page.country.name} con ${page.payment.name} para ${page.game.name} y ${bonusPhrase}. Ruta depósito-retiro en CLP, rollover real y licencias.`;

  return {
    title,
    description,
    robots: isEmptyNoDeposit
      ? { index: false, follow: true }
      : { index: true, follow: true },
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

function buildFaqItems(
  page: SeoPageData,
  minDepositLabel: string,
  supportsDirectWithdrawal: boolean
) {
  const withdrawalAnswer = supportsDirectWithdrawal
    ? `Sí. Los operadores compatibles con ${page.payment.name} en ${page.country.name} permiten tanto depositar como solicitar retiros directamente hacia ${page.payment.name}, sujetos a verificación de identidad (KYC).`
    : `${page.payment.name} se utiliza principalmente para depósitos instantáneos en CLP. Para retirar tus ganancias, el casino procesa el cobro vía transferencia bancaria local o CuentaRUT a tu nombre (generalmente entre 1 y 24 horas hábiles tras validar KYC).`;

  return [
    {
      question: `¿Se puede retirar dinero con ${page.payment.name} jugando ${page.game.name} en ${page.country.name}?`,
      answer: withdrawalAnswer,
    },
    {
      question: `¿Cuál es el depósito mínimo en CLP para jugar ${page.game.name} con ${page.payment.name}?`,
      answer: `En los operadores verificados de esta guía puedes comenzar desde ${minDepositLabel}. Recuerda revisar el mínimo específico para activar promociones en nuestra Calculadora de Rollover.`,
    },
    {
      question: `¿Cómo aporta ${page.game.name} al rollover de un bono de casino?`,
      answer: `Cada juego contribuye en un porcentaje distinto al requisito de apuesta: las tragamonedas suelen aportar 100%, mientras que juegos rápidos o en vivo (como Aviator, Mines, Spaceman, Plinko o Ruleta en Vivo) pueden aportar entre 0% y 10%. Usa la calculadora de esta página para ver el monto exacto en CLP antes de activar el bono.`,
    },
    {
      question: `¿Los casinos analizados tienen licencia chilena?`,
      answer: `Mientras el marco regulatorio de plataformas online continúa en trámite legislativo en Chile, ningún operador cuenta con licencia local chilena. Solo comparamos operadores internacionales con licencias extranjeras verificables (como MGA, Curaçao GCB o EMTA) y políticas de juego responsable (+18).`,
    },
  ];
}

async function SeoArticle({ params }: PageProps) {
  const rawParams = await params;
  const country = rawParams.country.toLowerCase();
  const payment = rawParams.payment.toLowerCase();
  const game = rawParams.game.toLowerCase();
  const bonus = rawParams.bonus.toLowerCase();

  const [page, casinoData] = await Promise.all([
    getSeoPage(country, payment, game, bonus),
    getEnrichedCasinosForGuide(country, payment, bonus),
  ]);

  if (!page) {
    notFound();
  }

  const canonicalPath = buildCanonicalPath(
    page.country.slug,
    page.payment.slug,
    page.game.slug,
    page.bonus.slug
  );
  const countryHubPath = buildCanonicalPath(page.country.slug);
  const paymentHubPath = buildCanonicalPath(page.country.slug, page.payment.slug);

  const isEmptyNoDeposit =
    page.bonus.slug === "sin-deposito" && casinoData.exactBonusOfferCount === 0;

  const topCasinos = casinoData.casinos.slice(0, 3);
  const winnerCasino = topCasinos[0] ?? null;
  const calculatorOffers: CalculatorOfferOption[] = topCasinos
    .filter((c) => c.offer !== null)
    .map((c) => ({
      casinoSlug: c.slug,
      casinoName: c.name,
      headline: c.offer!.headline,
      matchPct: c.offer!.matchPct,
      maxBonusLocal: c.offer!.maxBonusLocal,
      minDepositLocal: c.offer!.minDepositLocal,
      wageringMultiplier: c.offer!.wageringMultiplier,
      validDays: c.offer!.validDays,
      gameContribution: c.offer!.gameContribution,
    }));

  const firstPaymentRoute = topCasinos.find((c) => c.paymentRoute)?.paymentRoute ?? null;
  const minDepositLabel = formatCLP(firstPaymentRoute?.minDepositLocal ?? 5000);
  const faqs = buildFaqItems(
    page,
    minDepositLabel,
    Boolean(firstPaymentRoute?.supportsWithdrawal)
  );

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Inicio", item: SITE_URL },
        {
          "@type": "ListItem",
          position: 2,
          name: page.country.name,
          item: `${SITE_URL}${countryHubPath}`,
        },
        {
          "@type": "ListItem",
          position: 3,
          name: page.payment.name,
          item: `${SITE_URL}${paymentHubPath}`,
        },
        {
          "@type": "ListItem",
          position: 4,
          name: page.h1_title,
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
    <article className="max-w-4xl mx-auto overflow-x-clip pb-20 sm:pb-0">
      <JsonLd data={structuredData} />

      <nav
        aria-label="Ruta de navegación"
        className="mb-5 flex flex-wrap items-center justify-between gap-3 text-xs"
      >
        <ol className="flex flex-wrap items-center gap-1.5 text-slate-400">
          <li>
            <Link href="/" className="hover:text-white transition">
              Inicio
            </Link>
          </li>
          <li aria-hidden="true" className="text-slate-600">/</li>
          <li>
            <Link href={countryHubPath} className="hover:text-white transition">
              {page.country.name}
            </Link>
          </li>
          <li aria-hidden="true" className="text-slate-600">/</li>
          <li>
            <Link
              href={paymentHubPath}
              className="text-sky-400 font-semibold hover:text-sky-300 transition"
            >
              {page.payment.name}
            </Link>
          </li>
          <li aria-hidden="true" className="text-slate-600">/</li>
          <li className="text-slate-300">{page.game.name}</li>
        </ol>
        <Link href="/" className="text-slate-400 hover:text-white transition shrink-0">
          ← Todas las guías
        </Link>
      </nav>

      <header className="mb-7 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <PaymentBadge slug={page.payment.slug} name={page.payment.name} href={paymentHubPath} />
          <span className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs font-semibold text-slate-300">
            {page.game.name}
          </span>
          <span className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs font-medium text-slate-400">
            {page.bonus.name}
          </span>
        </div>

        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white leading-tight">
          {page.h1_title}
        </h1>

        <p className="text-sm sm:text-base text-slate-400 leading-relaxed max-w-3xl">
          Comparativa verificada en pesos chilenos (CLP) con ruta real{" "}
          <strong className="text-slate-200">Depósito → Retiro</strong> para{" "}
          <strong className="text-slate-200">{page.payment.name}</strong> y condiciones reales de
          rollover en <strong className="text-slate-200">{page.game.name}</strong>.
        </p>

        <TrustStrip />
      </header>

      {isEmptyNoDeposit && (
        <aside className="mb-7 rounded-2xl border border-amber-400/35 bg-amber-400/10 p-5 space-y-2">
          <p className="text-xs uppercase tracking-wider font-bold text-amber-300">
            Actualización honesta de disponibilidad en {page.country.name}
          </p>
          <p className="text-sm text-amber-100 leading-relaxed">
            Actualmente <strong>no existen bonos sin depósito activos</strong> con retiro verificado
            para {page.payment.name} en operadores internacionales con licencia auditable. Debajo te
            mostramos las{" "}
            <strong>alternativas reales con menor depósito mínimo (desde {minDepositLabel})</strong>{" "}
            y retiro comprobado en Chile.
          </p>
        </aside>
      )}

      {/* Comparativa de operadores */}
      <section aria-label="Comparativa de operadores recomendados" className="space-y-4 mb-10">
        {topCasinos.map((casino, index) => {
          const isTop = index === 0;
          const slot = isEmptyNoDeposit
            ? `sin_deposito_alt_${index + 1}`
            : `table_row_${index + 1}`;
          const outHref = `/out/${casino.slug}?from=${encodeURIComponent(canonicalPath)}&slot=${slot}`;
          const licenseLabel = casino.licenseAuthority
            ? casino.licenseNumber
              ? `${casino.licenseAuthority} · ${casino.licenseNumber}`
              : casino.licenseAuthority
            : "Licencia internacional verificada";

          return (
            <div
              key={casino.slug}
              className={`relative rounded-2xl p-5 md:p-6 transition-all ${
                isTop ? "surface-card-featured" : "surface-card"
              }`}
            >
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                {isTop ? (
                  <span className="inline-flex items-center gap-1 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-slate-950 bg-amber-400 rounded-full">
                    ★ #1 Mejor opción con {page.payment.name}
                  </span>
                ) : (
                  <span className="inline-block px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-slate-300 bg-white/[0.06] border border-white/10 rounded-full">
                    Top #{index + 1} verificado
                  </span>
                )}

                <ScorePill score={casino.casinoRankScore} />
              </div>

              <div className="flex flex-col md:flex-row md:items-start justify-between gap-5">
                <div className="space-y-3.5 flex-1 min-w-0">
                  <div className="flex items-center gap-3.5">
                    <CasinoAvatar slug={casino.slug} name={casino.name} size="md" />
                    <div className="min-w-0">
                      <h2 className="text-xl font-extrabold text-white leading-tight">
                        <Link
                          href={`/casinos/${casino.slug}`}
                          className="hover:text-sky-300 transition"
                        >
                          {index + 1}. {casino.name}
                        </Link>
                      </h2>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Licencia extranjera:{" "}
                        <span className="text-slate-300">{licenseLabel}</span>
                      </p>
                    </div>
                  </div>

                  <p className="text-base font-bold text-white leading-snug">
                    {casino.bonusText}
                  </p>

                  {casino.offer && (
                    <div className="flex flex-wrap gap-2 text-xs text-slate-300">
                      <span className="rounded-lg bg-[#080d18] border border-white/10 px-2.5 py-1">
                        Rollover:{" "}
                        <strong className="font-num text-white">
                          {casino.offer.wageringMultiplier}x
                        </strong>
                      </span>
                      <span className="rounded-lg bg-[#080d18] border border-white/10 px-2.5 py-1">
                        Depósito mín.:{" "}
                        <strong className="font-num text-white">
                          {formatCLP(casino.offer.minDepositLocal)}
                        </strong>
                      </span>
                      {casino.offer.validDays && (
                        <span className="rounded-lg bg-[#080d18] border border-white/10 px-2.5 py-1">
                          Plazo:{" "}
                          <strong className="font-num text-white">
                            {casino.offer.validDays} días
                          </strong>
                        </span>
                      )}
                    </div>
                  )}

                  {/* P1-1: Bloque Ruta Depósito -> Retiro en CLP */}
                  <div className="rounded-xl border border-white/[0.08] bg-[#070c17] p-3.5 space-y-2 text-xs">
                    <p className="text-[11px] uppercase tracking-wider text-sky-400 font-bold">
                      Ruta Depósito → Retiro ({page.payment.name})
                    </p>
                    {casino.paymentRoute ? (
                      <>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-slate-300">
                          <div>
                            <span className="text-slate-500 block text-[11px]">Depósito mín.</span>
                            <strong className="font-num text-white">
                              {formatCLP(casino.paymentRoute.minDepositLocal)}
                            </strong>
                          </div>
                          <div>
                            <span className="text-slate-500 block text-[11px]">
                              Retiro directo {page.payment.name}
                            </span>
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
                            <span className="text-slate-500 block text-[11px]">Plazo retiro</span>
                            <strong className="font-num text-white">
                              {casino.paymentRoute.withdrawalEtaHours
                                ? `~${casino.paymentRoute.withdrawalEtaHours}h`
                                : "1–24h"}
                            </strong>
                          </div>
                        </div>
                        {casino.paymentRoute.notes && (
                          <p className="text-[11px] text-slate-400 pt-1 leading-relaxed border-t border-white/[0.05]">
                            {casino.paymentRoute.notes}
                          </p>
                        )}
                      </>
                    ) : (
                      <p className="text-slate-400 leading-relaxed">
                        Este operador destaca en {page.country.name} con métodos alternativos (ej.
                        USDT / transferencia). Verifica el cajero antes de depositar.
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {casino.highlights.map((tag) => (
                      <span
                        key={tag}
                        className="text-[11px] text-slate-300 bg-white/[0.04] border border-white/[0.07] px-2 py-0.5 rounded-md"
                      >
                        ✓ {tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col items-stretch md:items-end gap-2 shrink-0 md:w-52">
                  <a
                    href={outHref}
                    target="_blank"
                    rel="nofollow sponsored noopener noreferrer"
                    className="cta-primary inline-flex items-center justify-center text-sm px-5 py-3.5 rounded-xl text-center"
                  >
                    {isTop ? `Jugar con ${page.payment.name} →` : "Ir a la oferta →"}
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
            </div>
          );
        })}

        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-500">
          <span>
            Datos verificados en CLP · Sin atribución de licencia local chilena.
          </span>
          <Link
            href="/metodologia"
            className="text-sky-400 hover:text-sky-300 font-medium"
          >
            Ver metodología del Score →
          </Link>
        </div>
      </section>

      {/* P1-2: Calculadora interactiva de Rollover en CLP */}
      {calculatorOffers.length > 0 && (
        <RolloverCalculator
          offers={calculatorOffers}
          gameSlug={page.game.slug}
          gameName={page.game.name}
          paymentName={page.payment.name}
          canonicalPath={canonicalPath}
        />
      )}

      {/* Contenido editorial */}
      <div
        className="surface-card rounded-2xl p-6 md:p-8 text-slate-300 break-words [&_h2]:text-2xl [&_h2]:font-extrabold [&_h2]:text-white [&_h2]:mt-7 [&_h2:first-child]:mt-0 [&_h2]:mb-3 [&_h3]:text-lg [&_h3]:font-bold [&_h3]:text-sky-300 [&_h3]:mt-6 [&_h3]:mb-2 [&_p]:mb-4 [&_p]:leading-relaxed [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-4 [&_li]:mb-2 [&_strong]:text-white [&_table]:block [&_table]:overflow-x-auto [&_table]:max-w-full"
        dangerouslySetInnerHTML={{ __html: page.body_html }}
      />

      {/* P1-6: Preguntas frecuentes visibles sincronizadas con FAQPage JSON-LD */}
      <section
        aria-labelledby="guide-faq-heading"
        className="mt-12 pt-8 border-t border-white/[0.08] space-y-4"
      >
        <h2 id="guide-faq-heading" className="text-2xl font-extrabold text-white">
          Preguntas frecuentes sobre {page.game.name} con {page.payment.name}
        </h2>
        <div className="space-y-3">
          {faqs.map((faq) => (
            <details
              key={faq.question}
              className="surface-card group rounded-xl p-4"
            >
              <summary className="cursor-pointer list-none font-semibold text-sm sm:text-base text-white flex items-center justify-between gap-3">
                <span>{faq.question}</span>
                <span className="text-sky-400 text-lg leading-none group-open:rotate-45 transition-transform">
                  +
                </span>
              </summary>
              <p className="mt-3 text-sm text-slate-300 leading-relaxed">{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <RelatedGuides
        countrySlug={page.country.slug}
        paymentSlug={page.payment.slug}
        paymentName={page.payment.name}
        gameSlug={page.game.slug}
        gameName={page.game.name}
        bonusSlug={page.bonus.slug}
      />

      {winnerCasino && (
        <StickyMobileCta
          casinoSlug={winnerCasino.slug}
          casinoName={winnerCasino.name}
          score={winnerCasino.casinoRankScore}
          headline={winnerCasino.bonusText}
          ctaLabel={`Jugar ${page.payment.name} →`}
          canonicalPath={canonicalPath}
        />
      )}
    </article>
  );
}

export default function DynamicSeoPage({ params }: PageProps) {
  return (
    <main className="min-h-screen py-10 md:py-12 px-4">
      <Suspense
        fallback={
          <div className="max-w-4xl mx-auto text-slate-400">Cargando guía...</div>
        }
      >
        <SeoArticle params={params} />
      </Suspense>
    </main>
  );
}
