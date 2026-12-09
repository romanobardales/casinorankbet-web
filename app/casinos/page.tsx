import Link from "next/link";
import type { Metadata } from "next";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import {
  formatCLP,
  getAllCasinoProfiles,
  getCanonicalComparePairs,
} from "@/lib/casinos";
import JsonLd from "@/components/JsonLd";

export const metadata: Metadata = {
  title: `Reseñas de Casinos Online en Chile (2026) | ${SITE_NAME}`,
  description:
    "Análisis cuantitativo de los mejores casinos online en Chile: Betano, Stake, Coolbet, Betsson y JugaBet. Licencias extranjeras, tiempos reales de retiro en CLP y comparativas cara a cara.",
  alternates: {
    canonical: "/casinos",
    languages: {
      "es-CL": "/casinos",
    },
  },
  openGraph: {
    title: `Reseñas de Casinos Online en Chile | ${SITE_NAME}`,
    description:
      "Fichas verificadas de operadores internacionales disponibles en Chile con CasinoRank Score, pagos CLP y comparativas directas.",
    url: "/casinos",
    type: "website",
    locale: "es_CL",
    siteName: SITE_NAME,
  },
};

export default async function CasinosDirectoryPage() {
  const profiles = await getAllCasinoProfiles("chile");
  const bySlug = new Map(profiles.map((p) => [p.slug, p]));
  const comparePairs = getCanonicalComparePairs(profiles.map((p) => p.slug));

  const breadcrumbJsonLd = {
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
    ],
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 py-10 md:py-12 px-4">
      <div className="max-w-4xl mx-auto space-y-10">
        <JsonLd data={breadcrumbJsonLd} />

        <header className="space-y-3">
          <p className="text-xs uppercase tracking-widest text-emerald-400 font-semibold">
            Análisis independientes · Chile (CLP)
          </p>
          <h1 className="text-3xl md:text-4xl font-extrabold text-white leading-tight">
            Reseñas de Casinos Online Verificados en Chile
          </h1>
          <p className="text-slate-400 text-base leading-relaxed">
            Evaluamos cada operador con nuestro{" "}
            <Link href="/metodologia" className="text-emerald-400 hover:text-emerald-300 underline">
              CasinoRank Score (0–10)
            </Link>
            : velocidad real de retiro, compatibilidad con WebPay, CuentaRUT, MACH, Tenpo, Khipu o
            USDT, licencia extranjera y rollover matemático.
          </p>
        </header>

        <section aria-label="Listado de reseñas de casinos" className="space-y-4">
          {profiles.map((casino, index) => {
            const outHref = `/out/${casino.slug}?from=${encodeURIComponent("/casinos")}&slot=casinos_dir_${index + 1}`;
            return (
              <article
                key={casino.slug}
                className={`rounded-2xl border p-5 md:p-6 space-y-4 ${
                  index === 0
                    ? "bg-slate-900/95 border-emerald-500/60 shadow-lg shadow-emerald-950/30"
                    : "bg-slate-900/75 border-slate-800"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="text-xl font-extrabold text-white">
                        {index + 1}.{" "}
                        <Link
                          href={`/casinos/${casino.slug}`}
                          className="hover:text-emerald-300 transition"
                        >
                          {casino.name}
                        </Link>
                      </h2>
                      <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                        Score {casino.casinoRankScore.toFixed(1)}/10
                      </span>
                      {casino.licenseAuthority && (
                        <span className="text-[11px] text-slate-300 bg-slate-800 px-2 py-0.5 rounded border border-slate-700">
                          {casino.licenseAuthority}
                        </span>
                      )}
                    </div>

                    <p className="text-sm font-semibold text-emerald-300">{casino.bonusText}</p>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pt-1">
                      <div className="rounded-lg bg-slate-950/80 border border-slate-800 p-2.5">
                        <span className="text-[10px] uppercase text-slate-500 block">Depósito mín.</span>
                        <strong className="text-white">{formatCLP(casino.lowestMinDeposit)}</strong>
                      </div>
                      <div className="rounded-lg bg-slate-950/80 border border-slate-800 p-2.5">
                        <span className="text-[10px] uppercase text-slate-500 block">Retiro desde</span>
                        <strong className="text-white">
                          {casino.fastestWithdrawalHours ? `~${casino.fastestWithdrawalHours}h` : "1–24h"}
                        </strong>
                      </div>
                      <div className="rounded-lg bg-slate-950/80 border border-slate-800 p-2.5">
                        <span className="text-[10px] uppercase text-slate-500 block">Rollover</span>
                        <strong className="text-white">
                          {casino.primaryOffer ? `${casino.primaryOffer.wageringMultiplier}x` : "Ver T&C"}
                        </strong>
                      </div>
                      <div className="rounded-lg bg-slate-950/80 border border-slate-800 p-2.5">
                        <span className="text-[10px] uppercase text-slate-500 block">Pagos Chile</span>
                        <strong className="text-white">
                          {casino.paymentRoutes.length > 0
                            ? `${casino.paymentRoutes.length} método(s)`
                            : "CLP / Cripto"}
                        </strong>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-stretch sm:items-end gap-2 shrink-0 sm:w-48">
                    <a
                      href={outHref}
                      target="_blank"
                      rel="nofollow sponsored noopener noreferrer"
                      className="inline-flex items-center justify-center rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-sm px-5 py-3 transition text-center"
                    >
                      Ir a {casino.name} →
                    </a>
                    <Link
                      href={`/casinos/${casino.slug}`}
                      className="inline-flex items-center justify-center rounded-xl border border-slate-700 hover:border-emerald-400 text-slate-200 hover:text-emerald-300 font-semibold text-xs px-4 py-2 transition text-center"
                    >
                      Leer reseña completa
                    </Link>
                    <span className="text-[11px] text-slate-500 text-center sm:text-right">
                      +18 · Aplican T&amp;C
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </section>

        {comparePairs.length > 0 && (
          <section
            aria-labelledby="versus-directory-heading"
            className="pt-8 border-t border-slate-800 space-y-4"
          >
            <div>
              <h2 id="versus-directory-heading" className="text-2xl font-bold text-white">
                Comparativas cara a cara (Cuál conviene más en Chile)
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                Enfrentamos comisiones, plazos de retiro, pagos locales en CLP y rollover real.
              </p>
            </div>

            <div className="grid gap-3 grid-cols-1 sm:grid-cols-2">
              {comparePairs.map((pair) => {
                const left = bySlug.get(pair.leftSlug);
                const right = bySlug.get(pair.rightSlug);
                if (!left || !right) return null;
                return (
                  <Link
                    key={pair.pairSlug}
                    href={`/casinos/comparar/${pair.pairSlug}`}
                    className="group rounded-xl border border-slate-800 bg-slate-900/60 hover:border-emerald-500/60 p-4 transition flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] uppercase tracking-wider text-emerald-400 font-semibold">
                        Comparativa CLP
                      </p>
                      <p className="text-sm font-bold text-white group-hover:text-emerald-300 transition truncate">
                        {left.name} vs {right.name}
                      </p>
                    </div>
                    <span className="text-xs text-emerald-400 font-semibold shrink-0">
                      Comparar →
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
