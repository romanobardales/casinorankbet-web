import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Juego Responsable (+18) | CasinoRankBet",
  description:
    "Pautas de juego responsable, herramientas de control y recursos gratuitos de ayuda profesional.",
  alternates: {
    canonical: "/juego-responsable",
  },
};

export default function JuegoResponsablePage() {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 py-12 px-4">
      <article className="max-w-3xl mx-auto space-y-6">
        <div>
          <p className="text-xs uppercase tracking-widest text-emerald-400 font-semibold mb-2">
            Compromiso +18
          </p>
          <h1 className="text-3xl md:text-4xl font-extrabold text-white">
            Juego Responsable
          </h1>
        </div>

        <p className="text-slate-300 leading-relaxed">
          En <strong className="text-white">CasinoRankBet</strong> promovemos el entretenimiento
          seguro y consciente. Las apuestas online están estrictamente prohibidas para menores
          de 18 años y nunca deben verse como una fuente de ingresos ni una solución a problemas
          financieros.
        </p>

        <section className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 space-y-3">
          <h2 className="text-xl font-bold text-white">Buenas prácticas recomendadas</h2>
          <ul className="list-disc pl-5 space-y-2 text-slate-300 text-sm leading-relaxed">
            <li>Establece un presupuesto cerrado de entretenimiento antes de empezar y no lo superes.</li>
            <li>Fija límites de tiempo y utiliza las herramientas de autoexclusión o límite de depósito del operador.</li>
            <li>Nunca intentes recuperar pérdidas apostando cantidades mayores.</li>
            <li>Evita jugar bajo estrés, cansancio o consumo de alcohol.</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-white">Organizaciones de ayuda gratuita</h2>
          <p className="text-slate-300 text-sm leading-relaxed">
            Si sientes que el juego está afectando tu bienestar personal, familiar o económico,
            puedes acudir de forma confidencial a cualquiera de estos recursos:
          </p>
          <ul className="space-y-2 text-sm">
            <li>
              <a
                href="https://www.gamblingtherapy.org/es/"
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="text-emerald-400 hover:text-emerald-300 underline"
              >
                Gambling Therapy (Soporte gratuito en español) →
              </a>
            </li>
            <li>
              <a
                href="https://www.jugadoresanonimos.org/"
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="text-emerald-400 hover:text-emerald-300 underline"
              >
                Jugadores Anónimos →
              </a>
            </li>
            <li>
              <a
                href="https://www.begambleaware.org/"
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="text-emerald-400 hover:text-emerald-300 underline"
              >
                BeGambleAware (Recursos internacionales) →
              </a>
            </li>
          </ul>
        </section>

        <section className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 space-y-2.5">
          <h2 className="text-xl font-bold text-white">Marco informativo en Chile</h2>
          <p className="text-slate-300 text-sm leading-relaxed">
            CasinoRankBet es un portal exclusivamente informativo y no opera juegos de azar. Los
            operadores analizados funcionan bajo licencias internacionales verificables (como MGA,
            Curaçao o Kahnawake) mientras la regulación específica de plataformas online continúa
            en trámite legislativo en Chile. Verifica siempre las herramientas de autoexclusión y
            límites de depósito disponibles en cada operador antes de jugar.
          </p>
        </section>

        <div className="pt-4">
          <Link href="/" className="text-sm text-emerald-400 hover:text-emerald-300 font-medium">
            ← Volver a las guías
          </Link>
        </div>
      </article>
    </main>
  );
}