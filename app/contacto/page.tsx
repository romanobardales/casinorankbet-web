import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contacto y Colaboraciones | CasinoRankBet",
  description:
    "Contacta con el equipo editorial y comercial de CasinoRankBet para consultas, correcciones de bonos y programas de afiliados.",
  alternates: {
    canonical: "/contacto",
  },
};

export default function ContactoPage() {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 py-12 px-4">
      <article className="max-w-3xl mx-auto space-y-6">
        <div>
          <p className="text-xs uppercase tracking-widest text-emerald-400 font-semibold mb-2">
            Equipo Editorial
          </p>
          <h1 className="text-3xl md:text-4xl font-extrabold text-white">
            Contacto y Colaboraciones
          </h1>
        </div>

        <p className="text-slate-300 leading-relaxed">
          ¿Detectaste un bono desactualizado, tienes dudas sobre alguna guía o representas a un
          operador interesado en aparecer en <strong className="text-white">CasinoRankBet</strong>?
          Escríbenos directamente y te responderemos en menos de 24–48 horas laborables.
        </p>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
              Correo oficial (Editorial y Afiliados)
            </p>
            <a
              href="mailto:contacto@casinorankbet.com"
              className="inline-block mt-1 text-xl font-bold text-emerald-400 hover:text-emerald-300 transition"
            >
              contacto@casinorankbet.com
            </a>
          </div>

          <div className="border-t border-slate-800 pt-4 text-xs text-slate-400 space-y-1">
            <p>• Revisión y actualización de bonos y términos promocionales.</p>
            <p>• Solicitudes de verificación para programas de afiliados y operadores con licencia.</p>
            <p>• Nota: No gestionamos cuentas de jugadores, depósitos ni soporte técnico de casinos terceros.</p>
          </div>
        </div>

        <div className="pt-4">
          <Link href="/" className="text-sm text-emerald-400 hover:text-emerald-300 font-medium">
            ← Volver a las guías
          </Link>
        </div>
      </article>
    </main>
  );
}