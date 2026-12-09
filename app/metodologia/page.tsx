import Link from "next/link";
import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: `Metodología y CasinoRank Score | ${SITE_NAME}`,
  description:
    "Conoce cómo evaluamos y puntuamos casinos online para Chile: velocidad de retiro, pagos locales CLP, condiciones reales de bonos y licencias verificables.",
  alternates: {
    canonical: "/metodologia",
  },
  openGraph: {
    title: `Metodología y CasinoRank Score | ${SITE_NAME}`,
    description:
      "Criterios cuantitativos del CasinoRank Score y verificación independiente de licencias internacionales.",
    url: "/metodologia",
    type: "article",
    locale: "es_CL",
    siteName: SITE_NAME,
  },
};

const WEIGHTS = [
  {
    name: "Velocidad y fiabilidad de retiros",
    weight: "30%",
    detail:
      "Medimos plazos reales de acreditación hacia bancos chilenos (transferencia / CuentaRUT) y cripto (USDT), límites mínimos en CLP y fricción en verificación KYC.",
  },
  {
    name: "Pagos locales en Chile (CLP)",
    weight: "25%",
    detail:
      "Evaluamos soporte efectivo de Webpay, CuentaRUT, transferencias locales y USDT, además de la ruta real Depósito → Retiro sin comisiones ocultas.",
  },
  {
    name: "Condiciones reales de bonos (Rollover)",
    weight: "25%",
    detail:
      "Auditamos el requisito de apuesta (rollover), plazo de vigencia, apuesta máxima permitida y el porcentaje real de contribución por juego (tragamonedas, crash games como Aviator/Plinko y ruleta en vivo).",
  },
  {
    name: "Catálogo de juegos y experiencia móvil",
    weight: "20%",
    detail:
      "Verificamos proveedores certificados (RTP auditable), disponibilidad real de los títulos analizados y rendimiento en teléfonos móviles (360px–390px).",
  },
];

export default function MetodologiaPage() {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 py-12 px-4">
      <article className="max-w-3xl mx-auto space-y-8">
        <header className="space-y-3">
          <p className="text-xs uppercase tracking-widest text-emerald-400 font-semibold">
            Transparencia Editorial · E-E-A-T
          </p>
          <h1 className="text-3xl md:text-4xl font-extrabold text-white leading-tight">
            Metodología de Evaluación y CasinoRank Score
          </h1>
          <p className="text-slate-300 leading-relaxed">
            En <strong className="text-white">{SITE_NAME}</strong> comparamos plataformas de juego
            online disponibles para jugadores en Chile con un enfoque cuantitativo: priorizamos la
            decisión práctica de depósito en pesos chilenos (CLP), reglas matemáticas de cada bono y
            tiempos reales de retiro.
          </p>
        </header>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-white">Ponderación del CasinoRank Score (0–10)</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {WEIGHTS.map((item) => (
              <div
                key={item.name}
                className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-white">{item.name}</h3>
                  <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-emerald-400/15 text-emerald-300 border border-emerald-500/30 shrink-0">
                    {item.weight}
                  </span>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-3">
          <h2 className="text-xl font-bold text-white">
            Verificación de licencias y marco regulatorio en Chile
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Mientras la regulación local de plataformas de apuestas online continúa en trámite
            legislativo en Chile, no atribuimos ni sugerimos licencia chilena a ningún operador.
            Solo listamos marcas internacionales con licencias extranjeras verificables (como Malta
            Gaming Authority — MGA, Curaçao Gaming Control Board o Kahnawake Gaming Commission) y
            políticas públicas de juego responsable (+18).
          </p>
        </section>

        <section className="space-y-3 text-sm text-slate-300 leading-relaxed">
          <h2 className="text-xl font-bold text-white">Independencia y divulgación comercial</h2>
          <p>
            CasinoRankBet se financia mediante acuerdos de afiliación con algunos operadores
            evaluados. Cuando un usuario mayor de 18 años accede a un casino a través de nuestros
            enlaces <code className="text-emerald-300">/out/</code> y decide registrarse, podemos
            recibir una comisión sin costo adicional para el jugador. Esta relación comercial nunca
            modifica los requisitos de verificación ni oculta condiciones desfavorables de rollover
            o retiro.
          </p>
          <p>
            Si detectas un cambio en términos promocionales, mínimos en CLP o disponibilidad de un
            método de pago, escríbenos a{" "}
            <a
              href="mailto:contacto@casinorankbet.com"
              className="text-emerald-400 hover:text-emerald-300 underline"
            >
              contacto@casinorankbet.com
            </a>{" "}
            para revisarlo y actualizar la guía correspondiente.
          </p>
        </section>

        <div className="pt-4 flex flex-wrap gap-5 text-sm">
          <Link href="/" className="text-emerald-400 hover:text-emerald-300 font-medium">
            ← Volver a las guías
          </Link>
          <Link
            href="/juego-responsable"
            className="text-slate-400 hover:text-emerald-300 transition"
          >
            Juego Responsable (+18)
          </Link>
        </div>
      </article>
    </main>
  );
}
