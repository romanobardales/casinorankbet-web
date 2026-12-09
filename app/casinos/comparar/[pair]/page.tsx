import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { SITE_NAME, SITE_URL, buildCanonicalPath } from "@/lib/site";
import {
  type CasinoFullProfile,
  buildCanonicalCompareSlug,
  formatCLP,
  getAllCasinoProfiles,
  parseCompareSlug,
} from "@/lib/casinos";
import JsonLd from "@/components/JsonLd";

type PageProps = {
  params: Promise<{ pair: string }>;
};

async function resolvePair(pair: string): Promise<{
  left: CasinoFullProfile;
  right: CasinoFullProfile;
  others: CasinoFullProfile[];
  canonicalSlug: string;
} | null> {
  const parsed = parseCompareSlug(pair);
  if (!parsed) return null;

  const all = await getAllCasinoProfiles("chile");
  const left = all.find((c) => c.slug === parsed[0]) ?? null;
  const right = all.find((c) => c.slug === parsed[1]) ?? null;

  if (!left || !right) return null;

  return {
    left,
    right,
    others: all.filter((c) => c.slug !== left.slug && c.slug !== right.slug),
    canonicalSlug: buildCanonicalCompareSlug(left.slug, right.slug),
  };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { pair } = await params;
  const resolved = await resolvePair(pair);
  if (!resolved) notFound();

  const { left, right, canonicalSlug } = resolved;
  const canonicalPath = buildCanonicalPath("casinos", "comparar", canonicalSlug);
  const title = `${left.name} vs ${right.name} en Chile (2026): ¿Cuál paga mejor? | ${SITE_NAME}`;
  const description = `Comparativa real en Chile: ${left.name} (${left.casinoRankScore.toFixed(1)}/10) vs ${right.name} (${right.casinoRankScore.toFixed(1)}/10). Tiempos de retiro en CLP, WebPay/CuentaRUT/USDT, licencia y rollover.`;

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

function pickWinnerLabel(
  leftVal: number,
  rightVal: number,
  leftName: string,
  rightName: string
): string {
  if (leftVal > rightVal) return leftName;
  if (rightVal > leftVal) return rightName;
  return "Empate técnico";
}

async function CompareContent({ params }: PageProps) {
  const { pair } = await params;
  const resolved = await resolvePair(pair);
  if (!resolved) notFound();

  const { left, right, others, canonicalSlug } = resolved;
  const canonicalPath = buildCanonicalPath("casinos", "comparar", canonicalSlug);

  const overallWinner =
    left.casinoRankScore >= right.casinoRankScore ? left : right;
  const withdrawalWinner = pickWinnerLabel(
    left.ratingWithdrawal,
    right.ratingWithdrawal,
    left.name,
    right.name
  );
  const paymentsWinner = pickWinnerLabel(
    left.ratingPayments,
    right.ratingPayments,
    left.name,
    right.name
  );
  const bonusWinner = pickWinnerLabel(
    left.ratingBonuses,
    right.ratingBonuses,
    left.name,
    right.name
  );

  const faqs = [
    {
      question: `¿Qué casino es mejor en Chile: ${left.name} o ${right.name}?`,
      answer: `En nuestro análisis cuantitativo (CasinoRank Score), ${overallWinner.name} lidera con ${overallWinner.casinoRankScore.toFixed(1)}/10 frente a ${(overallWinner.slug === left.slug ? right : left).casinoRankScore.toFixed(1)}/10. Si priorizas retiros rápidos destaca ${withdrawalWinner}; para pagos locales en CLP, ${paymentsWinner}.`,
    },
    {
      question: `¿Cuál paga más rápido entre ${left.name} y ${right.name}?`,
      answer: `${left.name} procesa retiros desde ~${left.fastestWithdrawalHours ?? 24}h (${left.ratingWithdrawal.toFixed(1)}/10 en velocidad), mientras que ${right.name} lo hace desde ~${right.fastestWithdrawalHours ?? 24}h (${right.ratingWithdrawal.toFixed(1)}/10), siempre sujetos a verificación KYC.`,
    },
    {
      question: `¿Cuál tiene mejor bono de bienvenida en CLP?`,
      answer: `${left.name} ofrece "${left.bonusText}" (${left.primaryOffer ? `rollover ${left.primaryOffer.wageringMultiplier}x` : "ver T&C"}) y ${right.name} ofrece "${right.bonusText}" (${right.primaryOffer ? `rollover ${right.primaryOffer.wageringMultiplier}x` : "ver T&C"}).`,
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
          name: `${left.name} vs ${right.name}`,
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

  const rows = [
    {
      label: "CasinoRank Score",
      left: `${left.casinoRankScore.toFixed(1)} / 10`,
      right: `${right.casinoRankScore.toFixed(1)} / 10`,
    },
    {
      label: "Licencia extranjera",
      left: left.licenseAuthority ?? "Internacional",
      right: right.licenseAuthority ?? "Internacional",
    },
    {
      label: "Depósito mínimo CLP",
      left: formatCLP(left.lowestMinDeposit),
      right: formatCLP(right.lowestMinDeposit),
    },
    {
      label: "Retiro más rápido",
      left: left.fastestWithdrawalHours ? `~${left.fastestWithdrawalHours}h` : "1–24h",
      right: right.fastestWithdrawalHours ? `~${right.fastestWithdrawalHours}h` : "1–24h",
    },
    {
      label: "Rollover bienvenida",
      left: left.primaryOffer ? `${left.primaryOffer.wageringMultiplier}x` : "Ver T&C",
      right: right.primaryOffer ? `${right.primaryOffer.wageringMultiplier}x` : "Ver T&C",
    },
    {
      label: "Pagos en Chile",
      left: left.paymentRoutes.map((p) => p.paymentName).join(", ") || "CLP / Cripto",
      right: right.paymentRoutes.map((p) => p.paymentName).join(", ") || "CLP / Cripto",
    },
  ];

  return (
    <article className="max-w-4xl mx-auto space-y-10 overflow-x-clip">
      <JsonLd data={structuredData} />

      <nav aria-label="Ruta de navegación" className="text-xs text-slate-400 flex flex-wrap items-center gap-1.5">
        <Link href="/" className="hover:text-emerald-400 transition">
          Inicio
        </Link>
        <span className="text-slate-600">/</span>
        <Link href="/casinos" className="hover:text-emerald-400 transition">
          Reseñas
        </Link>
        <span className="text-slate-600">/</span>
        <span className="text-emerald-400 font-semibold">
          {left.name} vs {right.name}
        </span>
      </nav>

      <header className="space-y-3">
        <p className="text-xs uppercase tracking-widest text-emerald-400 font-semibold">
          Comparativa directa · Chile (CLP)
        </p>
        <h1 className="text-3xl md:text-4xl font-extrabold text-white leading-tight">
          {left.name} vs {right.name}: ¿Cuál conviene más en Chile?
        </h1>
        <p className="text-slate-400 text-base leading-relaxed">
          Comparamos ambos operadores con datos objetivos en pesos chilenos (CLP): velocidad de
          retiro, compatibilidad bancaria local, rollover y licencia extranjera verificable.
        </p>
      </header>

      {/* Veredicto rápido */}
      <section className="rounded-2xl border border-emerald-500/40 bg-emerald-500/5 p-5 space-y-3">
        <p className="text-xs uppercase tracking-wider font-bold text-emerald-400">
          Veredicto rápido CasinoRankBet
        </p>
        <div className="grid gap-3 grid-cols-1 sm:grid-cols-3 text-xs">
          <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3">
            <span className="text-slate-400 block">Mejor nota global</span>
            <strong className="text-white text-sm">{overallWinner.name}</strong>
          </div>
          <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3">
            <span className="text-slate-400 block">Retiros más rápidos</span>
            <strong className="text-white text-sm">{withdrawalWinner}</strong>
          </div>
          <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3">
            <span className="text-slate-400 block">Mejores pagos CLP / Bono</span>
            <strong className="text-white text-sm">
              {paymentsWinner} / {bonusWinner}
            </strong>
          </div>
        </div>
      </section>

      {/* Tarjetas cara a cara con CTA */}
      <section className="grid gap-4 grid-cols-1 md:grid-cols-2">
        {[
          { casino: left, slot: "vs_left" },
          { casino: right, slot: "vs_right" },
        ].map(({ casino, slot }) => {
          const isWinner = casino.slug === overallWinner.slug;
          const outHref = `/out/${casino.slug}?from=${encodeURIComponent(canonicalPath)}&slot=${slot}`;
          return (
            <div
              key={casino.slug}
              className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 ${
                isWinner
                  ? "bg-slate-900/95 border-emerald-500/60 shadow-lg shadow-emerald-950/30"
                  : "bg-slate-900/75 border-slate-800"
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-[11px] uppercase tracking-wider font-bold px-2.5 py-0.5 rounded-full ${
                      isWinner
                        ? "bg-emerald-400 text-slate-950"
                        : "bg-slate-800 text-slate-300"
                    }`}
                  >
                    {isWinner ? "★ Ganador Score" : "Alternativa verificada"}
                  </span>
                  <span className="text-xs font-extrabold text-amber-300">
                    {casino.casinoRankScore.toFixed(1)}/10
                  </span>
                </div>

                <h2 className="text-2xl font-extrabold text-white">{casino.name}</h2>
                <p className="text-sm font-semibold text-emerald-300">{casino.bonusText}</p>
                <ul className="space-y-1.5 text-xs text-slate-300 pt-1">
                  {casino.pros.slice(0, 3).map((pro) => (
                    <li key={pro} className="flex items-start gap-1.5">
                      <span className="text-emerald-400 font-bold">✓</span>
                      <span>{pro}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2 pt-2">
                <a
                  href={outHref}
                  target="_blank"
                  rel="nofollow sponsored noopener noreferrer"
                  className="w-full inline-flex items-center justify-center rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-sm px-5 py-3 transition text-center"
                >
                  Ir a {casino.name} →
                </a>
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>+18 · Aplican T&amp;C</span>
                  <Link
                    href={`/casinos/${casino.slug}`}
                    className="text-emerald-400 hover:text-emerald-300 font-medium"
                  >
                    Ver reseña →
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* Tabla comparativa responsive */}
      <section aria-labelledby="compare-table-heading" className="space-y-3">
        <h2 id="compare-table-heading" className="text-2xl font-bold text-white">
          Tabla comparativa en detalle
        </h2>
        <div className="overflow-x-auto rounded-2xl border border-slate-800">
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead className="bg-slate-900 text-slate-300 border-b border-slate-800">
              <tr>
                <th className="py-3 px-4 font-semibold">Criterio</th>
                <th className="py-3 px-4 font-bold text-white">{left.name}</th>
                <th className="py-3 px-4 font-bold text-white">{right.name}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 bg-slate-950/60">
              {rows.map((row) => (
                <tr key={row.label}>
                  <td className="py-3 px-4 font-medium text-slate-400">{row.label}</td>
                  <td className="py-3 px-4 text-slate-200">{row.left}</td>
                  <td className="py-3 px-4 text-slate-200">{row.right}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* FAQs */}
      <section aria-labelledby="compare-faq-heading" className="space-y-3 pt-4 border-t border-slate-800">
        <h2 id="compare-faq-heading" className="text-xl font-bold text-white">
          Preguntas frecuentes: {left.name} vs {right.name}
        </h2>
        {faqs.map((faq) => (
          <details
            key={faq.question}
            className="group rounded-xl border border-slate-800 bg-slate-900/60 p-4"
          >
            <summary className="cursor-pointer list-none font-semibold text-sm text-white flex items-center justify-between gap-3">
              <span>{faq.question}</span>
              <span className="text-emerald-400 text-lg leading-none group-open:rotate-45 transition-transform">
                +
              </span>
            </summary>
            <p className="mt-2.5 text-sm text-slate-300 leading-relaxed">{faq.answer}</p>
          </details>
        ))}
      </section>

      {others.length > 0 && (
        <section className="pt-4 border-t border-slate-800 space-y-3">
          <h2 className="text-lg font-bold text-white">Otras reseñas en Chile</h2>
          <div className="flex flex-wrap gap-2">
            {others.map((other) => (
              <Link
                key={other.slug}
                href={`/casinos/${other.slug}`}
                className="rounded-lg border border-slate-800 bg-slate-900 hover:border-emerald-500/60 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:text-emerald-300 transition"
              >
                Reseña {other.name} ({other.casinoRankScore.toFixed(1)}/10) →
              </Link>
            ))}
          </div>
        </section>
      )}
    </article>
  );
}

export default function CompareCasinosPage({ params }: PageProps) {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 py-10 md:py-12 px-4">
      <Suspense
        fallback={
          <div className="max-w-4xl mx-auto text-slate-400">Cargando comparativa...</div>
        }
      >
        <CompareContent params={params} />
      </Suspense>
    </main>
  );
}
