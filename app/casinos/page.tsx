import Link from "next/link";
import type { Metadata } from "next";
import { SITE_NAME, SITE_URL } from "@/lib/site";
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
    <main className="min-h-screen py-10 md:py-12 px-4">
      <div className="max-w-5xl mx-auto space-y-10">
        <JsonLd data={breadcrumbJsonLd} />

        <header className="space-y-4">
          <p className="text-xs uppercase tracking-widest text-sky-400 font-semibold">
            Análisis independientes · Chile (CLP)
          </p>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white leading-tight">
            Reseñas de Casinos Online Verificados en Chile
          </h1>
          <p className="text-slate-400 text-base leading-relaxed max-w-3xl">
            Evaluamos cada operador con nuestro{" "}
            <Link href="/metodologia" className="text-sky-400 hover:text-sky-300 underline">
              CasinoRank Score (0–10)
            </Link>
            : velocidad real de retiro, compatibilidad con WebPay, CuentaRUT, MACH, Tenpo, Khipu o
            USDT, licencia extranjera y rollover matemático.
          </p>
          <TrustStrip />
        </header>

        <section aria-label="Listado de reseñas de casinos" className="space-y-4">
          {profiles.map((casino, index) => {
            const outHref = `/out/${casino.slug}?from=${encodeURIComponent("/casinos")}&slot=casinos_dir_${index + 1}`;
            return (
              <article
                key={casino.slug}
                className={`rounded-2xl p-5 md:p-6 space-y-4 ${
                  index === 0 ? "surface-card-featured" : "surface-card"
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-5">
                  <div className="flex items-start gap-3.5 flex-1 min-w-0">
                    <CasinoAvatar slug={casino.slug} name={casino.name} size="lg" />
                    <div className="space-y-2.5 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        {index === 0 && (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase bg-amber-400 text-slate-950">
                            ★ #1 Score Chile
                          </span>
                        )}
                        <h2 className="text-xl font-extrabold text-white">
                          {index + 1}.{" "}
                          <Link
                            href={`/casinos/${casino.slug}`}
                            className="hover:text-sky-300 transition"
                          >
                            {casino.name}
                          </Link>
                        </h2>
                        <ScorePill score={casino.casinoRankScore} />
                        {casino.licenseAuthority && (
                          <span className="text-[11px] text-slate-300 bg-white/[0.04] px-2 py-0.5 rounded border border-white/10">
                            {casino.licenseAuthority}
                          </span>
                        )}
                      </div>

                      <p className="text-sm sm:text-base font-bold text-slate-100">
                        {casino.bonusText}
                      </p>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                        <div className="rounded-lg bg-[#070c17] border border-white/[0.07] p-2.5">
                          <span className="text-[10px] uppercase text-slate-500 block">
                            Depósito mín.
                          </span>
                          <strong className="font-num text-white">
                            {formatCLP(casino.lowestMinDeposit)}
                          </strong>
                        </div>
                        <div className="rounded-lg bg-[#070c17] border border-white/[0.07] p-2.5">
                          <span className="text-[10px] uppercase text-slate-500 block">
                            Retiro desde
                          </span>
                          <strong className="font-num text-white">
                            {casino.fastestWithdrawalHours
                              ? `~${casino.fastestWithdrawalHours}h`
                              : "1–24h"}
                          </strong>
                        </div>
                        <div className="rounded-lg bg-[#070c17] border border-white/[0.07] p-2.5">
                          <span className="text-[10px] uppercase text-slate-500 block">
                            Rollover
                          </span>
                          <strong className="font-num text-white">
                            {casino.primaryOffer
                              ? `${casino.primaryOffer.wageringMultiplier}x`
                              : "Ver T&C"}
                          </strong>
                        </div>
                        <div className="rounded-lg bg-[#070c17] border border-white/[0.07] p-2.5">
                          <span className="text-[10px] uppercase text-slate-500 block">
                            Pagos Chile
                          </span>
                          <strong className="font-num text-white">
                            {casino.paymentRoutes.length > 0
                              ? `${casino.paymentRoutes.length} método(s)`
                              : "CLP / Cripto"}
                          </strong>
                        </div>
                      </div>

                      {casino.paymentRoutes.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {casino.paymentRoutes.map((route) => (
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
                      className="cta-primary inline-flex items-center justify-center rounded-xl text-sm px-5 py-3 text-center"
                    >
                      Ir a {casino.name} →
                    </a>
                    <Link
                      href={`/casinos/${casino.slug}`}
                      className="inline-flex items-center justify-center rounded-xl border border-white/12 bg-white/[0.03] hover:border-sky-400/50 text-slate-200 hover:text-white font-semibold text-xs px-4 py-2.5 transition text-center"
                    >
                      Leer reseña completa
                    </Link>
                    <span className="text-[11px] text-slate-500 text-center md:text-right">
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
            className="pt-8 border-t border-white/[0.08] space-y-4"
          >
            <div>
              <h2 id="versus-directory-heading" className="text-2xl font-extrabold text-white">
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
                    className="surface-card group rounded-xl hover:border-sky-400/45 p-4 transition flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex -space-x-2 shrink-0">
                        <CasinoAvatar slug={left.slug} name={left.name} size="sm" />
                        <CasinoAvatar slug={right.slug} name={right.name} size="sm" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] uppercase tracking-wider text-sky-400 font-semibold">
                          Comparativa CLP
                        </p>
                        <p className="text-sm font-bold text-white group-hover:text-sky-200 transition truncate">
                          {left.name} vs {right.name}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs text-sky-400 font-semibold shrink-0">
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
