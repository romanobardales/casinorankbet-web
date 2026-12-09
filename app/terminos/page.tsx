import Link from "next/link";
import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: `Términos y Condiciones | ${SITE_NAME}`,
  description:
    "Condiciones de uso del portal informativo CasinoRankBet, restricción +18, divulgación de afiliados y exención de responsabilidad.",
  alternates: {
    canonical: "/terminos",
  },
  openGraph: {
    title: `Términos y Condiciones | ${SITE_NAME}`,
    description:
      "Términos de uso, requisito de mayoría de edad (+18) y alcance editorial de CasinoRankBet.",
    url: "/terminos",
    type: "article",
    locale: "es_CL",
    siteName: SITE_NAME,
  },
};

export default function TerminosPage() {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 py-12 px-4">
      <article className="max-w-3xl mx-auto space-y-6">
        <header>
          <p className="text-xs uppercase tracking-widest text-emerald-400 font-semibold mb-2">
            Marco Legal
          </p>
          <h1 className="text-3xl md:text-4xl font-extrabold text-white">
            Términos y Condiciones de Uso
          </h1>
          <p className="text-xs text-slate-500 mt-2">Última actualización: Diciembre 2026</p>
        </header>

        <section className="space-y-2.5 text-slate-300 text-sm leading-relaxed">
          <h2 className="text-xl font-bold text-white">1. Naturaleza informativa del portal</h2>
          <p>
            <strong className="text-white">{SITE_NAME}</strong> es un medio digital independiente de
            comparación y análisis informativo sobre casinos online, métodos de pago y bonos
            promocionales. No operamos juegos de azar, no aceptamos apuestas ni procesamos
            depósitos, retiros o cuentas de usuario.
          </p>
        </section>

        <section className="space-y-2.5 text-slate-300 text-sm leading-relaxed">
          <h2 className="text-xl font-bold text-white">2. Restricción estricta para mayores de 18 años (+18)</h2>
          <p>
            El acceso y uso de este sitio está destinado exclusivamente a personas mayores de 18
            años (o la edad mínima legal aplicable en su jurisdicción). Es responsabilidad exclusiva
            del usuario verificar la legalidad del juego online en su país o territorio antes de
            registrarse en cualquier operador tercero.
          </p>
        </section>

        <section className="space-y-2.5 text-slate-300 text-sm leading-relaxed">
          <h2 className="text-xl font-bold text-white">3. Licencias extranjeras y situación regulatoria en Chile</h2>
          <p>
            Los operadores reseñados en nuestras guías operan bajo licencias internacionales
            emitidas en jurisdicciones extranjeras (por ejemplo, Malta, Curaçao o Kahnawake).
            CasinoRankBet no afirma que ningún operador posea licencia local chilena mientras la
            legislación específica para plataformas online continúe en trámite en Chile.
          </p>
        </section>

        <section className="space-y-2.5 text-slate-300 text-sm leading-relaxed">
          <h2 className="text-xl font-bold text-white">4. Exactitud de bonos y condiciones de terceros</h2>
          <p>
            Aunque verificamos periódicamente montos en CLP, requisitos de rollover, plazos de
            retiro y compatibilidad de métodos de pago, los operadores pueden modificar sus términos
            promocionales sin previo aviso. Antes de depositar, revisa siempre los Términos y
            Condiciones vigentes directamente en el sitio web del operador.
          </p>
        </section>

        <section className="space-y-2.5 text-slate-300 text-sm leading-relaxed">
          <h2 className="text-xl font-bold text-white">5. Enlaces de afiliados y responsabilidad</h2>
          <p>
            Algunos enlaces salientes identificados mediante rutas internas <code className="text-emerald-300">/out/</code>{" "}
            son enlaces de afiliación comercial (<code className="text-slate-400">rel=&quot;nofollow sponsored&quot;</code>).
            CasinoRankBet no asume responsabilidad por disputas, pérdidas económicas, bloqueos de
            cuenta o soporte técnico derivados de la relación contractual entre el usuario y un
            operador externo.
          </p>
        </section>

        <section className="space-y-2.5 text-slate-300 text-sm leading-relaxed">
          <h2 className="text-xl font-bold text-white">6. Contacto</h2>
          <p>
            Para consultas legales, solicitudes de corrección editorial o reclamos de derechos,
            escríbenos a{" "}
            <a
              href="mailto:contacto@casinorankbet.com"
              className="text-emerald-400 hover:text-emerald-300 underline"
            >
              contacto@casinorankbet.com
            </a>
            .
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
