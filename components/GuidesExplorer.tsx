"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

export type GuideItem = {
  href: string;
  h1_title: string;
  countrySlug: string;
  countryName: string;
  paymentSlug: string;
  paymentName: string;
  gameSlug: string;
  gameName: string;
  bonusSlug: string;
  bonusName: string;
};

type Props = {
  guides: GuideItem[];
};

export default function GuidesExplorer({ guides }: Props) {
  const [selectedCountry, setSelectedCountry] = useState<string>("all");
  const [selectedPayment, setSelectedPayment] = useState<string>("all");
  const [selectedGame, setSelectedGame] = useState<string>("all");
  const [selectedBonus, setSelectedBonus] = useState<string>("all");

  const countries = useMemo(
    () => Array.from(new Set(guides.map((g) => g.countryName))).sort(),
    [guides]
  );
  const payments = useMemo(
    () => Array.from(new Set(guides.map((g) => g.paymentName))).sort(),
    [guides]
  );
  const games = useMemo(
    () => Array.from(new Set(guides.map((g) => g.gameName))).sort(),
    [guides]
  );
  const bonuses = useMemo(
    () => Array.from(new Set(guides.map((g) => g.bonusName))).sort(),
    [guides]
  );

  const filteredGuides = useMemo(() => {
    return guides.filter((g) => {
      if (selectedCountry !== "all" && g.countryName !== selectedCountry) return false;
      if (selectedPayment !== "all" && g.paymentName !== selectedPayment) return false;
      if (selectedGame !== "all" && g.gameName !== selectedGame) return false;
      if (selectedBonus !== "all" && g.bonusName !== selectedBonus) return false;
      return true;
    });
  }, [guides, selectedCountry, selectedPayment, selectedGame, selectedBonus]);

  const hasActiveFilters =
    selectedCountry !== "all" ||
    selectedPayment !== "all" ||
    selectedGame !== "all" ||
    selectedBonus !== "all";

  const resetFilters = () => {
    setSelectedCountry("all");
    setSelectedPayment("all");
    setSelectedGame("all");
    setSelectedBonus("all");
  };

  const pillClass = (active: boolean) =>
    `px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border cursor-pointer ${
      active
        ? "bg-emerald-400 text-slate-950 border-emerald-400"
        : "bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-600 hover:text-white"
    }`;

  return (
    <div>
      {/* Panel de filtros */}
      <section className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 mb-8 space-y-4">
        {countries.length > 1 && (
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold mb-2">
              País
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedCountry("all")}
                className={pillClass(selectedCountry === "all")}
              >
                Todos
              </button>
              {countries.map((country) => (
                <button
                  key={country}
                  type="button"
                  onClick={() => setSelectedCountry(country)}
                  className={pillClass(selectedCountry === country)}
                >
                  {country}
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold mb-2">
            Método de pago
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedPayment("all")}
              className={pillClass(selectedPayment === "all")}
            >
              Todos
            </button>
            {payments.map((payment) => (
              <button
                key={payment}
                type="button"
                onClick={() => setSelectedPayment(payment)}
                className={pillClass(selectedPayment === payment)}
              >
                {payment}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold mb-2">
            Juego
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedGame("all")}
              className={pillClass(selectedGame === "all")}
            >
              Todos
            </button>
            {games.map((game) => (
              <button
                key={game}
                type="button"
                onClick={() => setSelectedGame(game)}
                className={pillClass(selectedGame === game)}
              >
                {game}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold mb-2">
            Tipo de bono
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedBonus("all")}
              className={pillClass(selectedBonus === "all")}
            >
              Todos
            </button>
            {bonuses.map((bonus) => (
              <button
                key={bonus}
                type="button"
                onClick={() => setSelectedBonus(bonus)}
                className={pillClass(selectedBonus === bonus)}
              >
                {bonus}
              </button>
            ))}
          </div>
        </div>

        <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
          <span>
            Mostrando <strong className="text-white">{filteredGuides.length}</strong> de{" "}
            {guides.length} guías verificadas
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-emerald-400 hover:text-emerald-300 font-semibold cursor-pointer"
            >
              Limpiar filtros ✕
            </button>
          )}
        </div>
      </section>

      {/* Listado de guías filtradas */}
      {filteredGuides.length === 0 ? (
        <div className="text-center py-14 bg-slate-900/40 border border-slate-800 rounded-2xl">
          <p className="text-slate-300 font-medium mb-3">
            No hay guías disponibles para esa combinación exacta todavía.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-4 py-2 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-sm transition cursor-pointer"
          >
            Ver todas las guías
          </button>
        </div>
      ) : (
        <section className="grid gap-4 sm:grid-cols-2">
          {filteredGuides.map((guide) => (
            <Link
              key={guide.href}
              href={guide.href}
              className="group flex flex-col justify-between bg-slate-900 border border-slate-800 hover:border-emerald-500/60 rounded-xl p-5 transition-all"
            >
              <div>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] uppercase tracking-wider text-emerald-400 font-semibold mb-2.5">
                  <span>{guide.countryName}</span>
                  <span className="text-slate-600">·</span>
                  <span>{guide.paymentName}</span>
                  <span className="text-slate-600">·</span>
                  <span>{guide.gameName}</span>
                </div>
                <h2 className="text-lg font-bold text-white group-hover:text-emerald-300 transition-colors leading-snug mb-4">
                  {guide.h1_title}
                </h2>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-800/70">
                <span className="text-xs text-slate-400 bg-slate-800/80 px-2.5 py-1 rounded-md">
                  {guide.bonusName}
                </span>
                <span className="text-sm text-emerald-400 font-medium">
                  Ver guía →
                </span>
              </div>
            </Link>
          ))}
        </section>
      )}
    </div>
  );
}