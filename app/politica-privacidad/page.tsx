import Link from "next/link";
import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: `Política de Privacidad y Afiliados | ${SITE_NAME}`,
  description:
    "Información sobre privacidad, telemetría técnica anónima y divulgación de enlaces de afiliado en CasinoRankBet.",
  alternates: {
    canonical: "/politica-privacidad",
  },
  openGraph: {
    title: `Política de Privacidad y Afiliados | ${SITE_NAME}`,
    description:
      "Cómo protegemos tu privacidad y gestionamos la atribución técnica anónima de enlaces en CasinoRankBet.",
    url: "/politica-privacidad",
    type: "article",
    locale: "es_CL",
    siteName: SITE_NAME,
  },
};

export default function PoliticaPrivacidadPage() {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 py-12 px-4">
      <article className="max-w-3xl mx-auto space-y-6">
        <header>
          <p className="text-xs uppercase tracking-widest text-emerald-400 font-semibold mb-2">
            Información Legal
          </p>
          <h1 className="text-3xl md:text-4xl font-extrabold text-white">
            Política de Privacidad y Divulgación de Afiliados
          </h1>
          <p className="text-xs text-slate-500 mt-2">Última actualización: Diciembre 2026</p>
        </header>

        <section className="space-y-3 text-slate-300 text-sm leading-relaxed">
          <h2 className="text-xl font-bold text-white">1. Naturaleza del sitio</h2>
          <p>
            {SITE_NAME} es un portal informativo independiente dedicado a comparar operadores de
            casino online, métodos de pago y bonos promocionales para jugadores mayores de 18 años.
            No operamos juegos de azar ni procesamos depósitos o retiros de usuarios.
          </p>
        </section>

        <section className="space-y-3 text-slate-300 text-sm leading-relaxed">
          <h2 className="text-xl font-bold text-white">2. Datos técnicos y privacidad</h2>
          <p>
            No solicitamos registro de cuenta ni recopilamos datos personales, bancarios o de
            identidad. Al hacer clic en enlaces salientes hacia operadores (<code className="text-emerald-300">/out/</code>),
            el servidor genera un identificador técnico aleatorio (UUID) y registra métricas
            anónimas agregadas (como página de origen, tipo de dispositivo, país aproximado y
            operador visitado) exclusivamente para medir el rendimiento del contenido, verificar la
            vigencia de ofertas y conciliar atribuciones de afiliación.
          </p>
        </section>

        <section className="space-y-3 text-slate-300 text-sm leading-relaxed">
          <h2 className="text-xl font-bold text-white">3. Enlaces de afiliado y sitios de terceros</h2>
          <p>
            Al hacer clic en un botón para visitar un operador serás redirigido a su plataforma
            externa, la cual cuenta con sus propios términos, condiciones y política de privacidad.
            CasinoRankBet puede recibir una comisión de afiliación si te registras a través de
            dichos enlaces, sin ningún coste adicional para ti.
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
