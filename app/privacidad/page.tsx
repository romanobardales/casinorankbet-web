import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Política de Privacidad y Afiliados | CasinoRankBet",
  description:
    "Información sobre privacidad, uso de datos técnicos y política de enlaces de afiliado en CasinoRankBet.",
  alternates: {
    canonical: "/privacidad",
  },
};

export default function PrivacidadPage() {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 py-12 px-4">
      <article className="max-w-3xl mx-auto space-y-6">
        <div>
          <p className="text-xs uppercase tracking-widest text-emerald-400 font-semibold mb-2">
            Información Legal
          </p>
          <h1 className="text-3xl md:text-4xl font-extrabold text-white">
            Política de Privacidad y Divulgación de Afiliados
          </h1>
          <p className="text-xs text-slate-500 mt-2">Última actualización: Diciembre 2026</p>
        </div>

        <section className="space-y-3 text-slate-300 text-sm leading-relaxed">
          <h2 className="text-xl font-bold text-white">1. Naturaleza del sitio</h2>
          <p>
            CasinoRankBet es un portal informativo independiente dedicado a comparar operadores
            de casino online, métodos de pago y bonos promocionales. No operamos juegos de azar
            ni procesamos depósitos o retiros de usuarios.
          </p>
        </section>

        <section className="space-y-3 text-slate-300 text-sm leading-relaxed">
          <h2 className="text-xl font-bold text-white">2. Datos técnicos y privacidad</h2>
          <p>
            No solicitamos registro de cuenta ni recopilamos datos bancarios o de identidad. Al
            navegar o hacer clic en enlaces salientes hacia operadores, el servidor puede registrar
            métricas técnicas anónimas (como país aproximado, página de origen y operador visitado)
            exclusivamente para medir el rendimiento del contenido y mantener las ofertas activas.
          </p>
        </section>

        <section className="space-y-3 text-slate-300 text-sm leading-relaxed">
          <h2 className="text-xl font-bold text-white">3. Enlaces de afiliado y terceros</h2>
          <p>
            Al hacer clic en un botón de reclamo de bono serás redirigido al sitio web oficial del
            operador correspondiente, el cual cuenta con sus propios términos, condiciones y
            política de privacidad. CasinoRankBet puede recibir una comisión de afiliación si te
            registras a través de dichos enlaces, sin ningún coste adicional para ti.
          </p>
        </section>

        <section className="space-y-3 text-slate-300 text-sm leading-relaxed">
          <h2 className="text-xl font-bold text-white">4. Contacto</h2>
          <p>
            Para cualquier consulta relacionada con privacidad, corrección de ofertas o retirada de
            contenido, escríbenos a{" "}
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