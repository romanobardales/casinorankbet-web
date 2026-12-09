"use client";

import { useMemo, useState } from "react";

export type CalculatorOfferOption = {
  casinoSlug: string;
  casinoName: string;
  headline: string;
  matchPct: number;
  maxBonusLocal: number;
  minDepositLocal: number;
  wageringMultiplier: number;
  validDays: number | null;
  gameContribution: Record<string, number>;
};

type Props = {
  offers: CalculatorOfferOption[];
  gameSlug: string;
  gameName: string;
  paymentName: string;
  canonicalPath: string;
};

const DEPOSIT_PRESETS = [5000, 10000, 20000, 50000, 100000];

function formatClp(value: number): string {
  return `$${new Intl.NumberFormat("es-CL").format(Math.round(value))} CLP`;
}

export default function RolloverCalculator({
  offers,
  gameSlug,
  gameName,
  paymentName,
  canonicalPath,
}: Props) {
  const [selectedSlug, setSelectedSlug] = useState<string>(
    offers[0]?.casinoSlug ?? ""
  );
  const [deposit, setDeposit] = useState<number>(20000);

  const selectedOffer = useMemo(
    () => offers.find((o) => o.casinoSlug === selectedSlug) ?? offers[0] ?? null,
    [offers, selectedSlug]
  );

  const calc = useMemo(() => {
    if (!selectedOffer) return null;

    const safeDeposit = Math.max(0, Number.isFinite(deposit) ? deposit : 0);
    const qualifies = safeDeposit >= selectedOffer.minDepositLocal;
    const rawBonus = qualifies
      ? Math.round((safeDeposit * selectedOffer.matchPct) / 100)
      : 0;
    const bonusAmount = Math.min(rawBonus, selectedOffer.maxBonusLocal);
    const totalBalance = safeDeposit + bonusAmount;
    const baseWagering = bonusAmount * selectedOffer.wageringMultiplier;

    const gamePct = selectedOffer.gameContribution[gameSlug] ?? 100;
    const adjustedWagering =
      gamePct > 0 ? Math.round(baseWagering / (gamePct / 100)) : null;

    return {
      safeDeposit,
      qualifies,
      bonusAmount,
      totalBalance,
      baseWagering,
      gamePct,
      adjustedWagering,
    };
  }, [deposit, gameSlug, selectedOffer]);

  if (!selectedOffer || !calc) return null;

  const ctaHref = `/out/${selectedOffer.casinoSlug}?from=${encodeURIComponent(canonicalPath)}&slot=calculator`;

  return (
    <section
      aria-labelledby="rollover-calc-heading"
      className="surface-card my-10 rounded-2xl border-sky-400/25 p-5 md:p-6 space-y-5"
    >
      <div className="space-y-1">
        <p className="text-[11px] uppercase tracking-widest text-sky-400 font-bold">
          Herramienta exclusiva · Simulador en CLP
        </p>
        <h2
          id="rollover-calc-heading"
          className="text-xl md:text-2xl font-extrabold text-white"
        >
          Calculadora de Rollover para {gameName}
        </h2>
        <p className="text-xs sm:text-sm text-slate-400">
          Simula tu depósito con {paymentName} y revisa cuánto debes apostar realmente antes de
          retirar ganancias.
        </p>
      </div>

      {offers.length > 1 && (
        <div className="space-y-2">
          <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
            1. Elige el operador
          </p>
          <div className="flex flex-wrap gap-2">
            {offers.map((offer) => {
              const active = offer.casinoSlug === selectedOffer.casinoSlug;
              return (
                <button
                  key={offer.casinoSlug}
                  type="button"
                  onClick={() => setSelectedSlug(offer.casinoSlug)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                    active
                      ? "bg-sky-400 text-slate-950 border-sky-300 shadow-sm shadow-sky-500/25"
                      : "bg-[#080d18] text-slate-300 border-white/10 hover:border-white/25"
                  }`}
                >
                  {offer.casinoName} ({offer.wageringMultiplier}x)
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="clp-deposit-input"
            className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold"
          >
            2. Tu depósito en CLP
          </label>
          <span className="text-xs text-slate-400">
            Mínimo:{" "}
            <strong className="font-num text-slate-200">
              {formatClp(selectedOffer.minDepositLocal)}
            </strong>
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {DEPOSIT_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setDeposit(preset)}
              className={`font-num px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                deposit === preset
                  ? "bg-sky-400/20 text-sky-200 border-sky-400/60"
                  : "bg-[#080d18] text-slate-300 border-white/10 hover:border-white/25"
              }`}
            >
              {formatClp(preset)}
            </button>
          ))}
        </div>

        <input
          id="clp-deposit-input"
          type="number"
          min={0}
          step={1000}
          value={deposit}
          onChange={(e) => setDeposit(Math.max(0, Number(e.target.value) || 0))}
          className="font-num w-full rounded-xl border border-white/15 bg-[#070b14] px-4 py-2.5 text-base font-bold text-white focus:border-sky-400 focus:outline-none"
        />
      </div>

      {!calc.qualifies ? (
        <div className="rounded-xl border border-amber-400/40 bg-amber-400/10 p-4 text-xs sm:text-sm text-amber-100">
          El depósito mínimo para activar esta oferta en{" "}
          <strong>{selectedOffer.casinoName}</strong> es de{" "}
          <strong className="font-num">{formatClp(selectedOffer.minDepositLocal)}</strong>. Sube el
          monto para ver el cálculo del bono.
        </div>
      ) : (
        <>
          <div className="grid gap-3 grid-cols-1 sm:grid-cols-3">
            <div className="rounded-xl border border-white/[0.08] bg-[#070c17] p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                Bono ({selectedOffer.matchPct}%)
              </p>
              <p className="font-num mt-1 text-lg font-extrabold text-emerald-400">
                +{formatClp(calc.bonusAmount)}
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-[#070c17] p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                Saldo total para jugar
              </p>
              <p className="font-num mt-1 text-lg font-extrabold text-white">
                {formatClp(calc.totalBalance)}
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-[#070c17] p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                Aporte de {gameName}
              </p>
              <p
                className={`font-num mt-1 text-lg font-extrabold ${
                  calc.gamePct >= 100
                    ? "text-emerald-400"
                    : calc.gamePct > 0
                      ? "text-amber-300"
                      : "text-rose-400"
                }`}
              >
                {calc.gamePct}%
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-[#070c17] p-4 space-y-1.5">
            {calc.adjustedWagering !== null ? (
              <>
                <p className="text-xs text-slate-400">
                  Apuesta total ajustada jugando{" "}
                  <strong className="text-slate-200">{gameName}</strong> (rollover{" "}
                  <span className="font-num">{selectedOffer.wageringMultiplier}x</span> ÷{" "}
                  <span className="font-num">{calc.gamePct}%</span>):
                </p>
                <p className="font-num text-xl font-black text-white">
                  {formatClp(calc.adjustedWagering)}
                </p>
                {calc.gamePct < 100 && (
                  <p className="text-xs text-amber-300">
                    Consejo: en Tragamonedas (100% de aporte) el mismo bono requiere solo{" "}
                    <strong className="font-num">{formatClp(calc.baseWagering)}</strong> en
                    apuestas totales.
                  </p>
                )}
              </>
            ) : (
              <>
                <p className="text-sm font-bold text-rose-300">
                  {gameName} aporta 0% al rollover en {selectedOffer.casinoName}
                </p>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Si activas el bono, te conviene liberar primero el requisito de{" "}
                  <strong className="font-num text-white">{formatClp(calc.baseWagering)}</strong> en
                  Tragamonedas (100% aporte) y luego pasar a {gameName}.
                </p>
              </>
            )}
          </div>
        </>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <p className="text-[11px] text-slate-500">
          {selectedOffer.headline}
          {selectedOffer.validDays ? ` · Plazo ${selectedOffer.validDays} días` : ""} · +18
        </p>
        <a
          href={ctaHref}
          target="_blank"
          rel="nofollow sponsored noopener noreferrer"
          className="cta-primary inline-flex items-center justify-center rounded-xl text-sm px-5 py-3 shrink-0 text-center"
        >
          Activar bono en {selectedOffer.casinoName} →
        </a>
      </div>
    </section>
  );
}
