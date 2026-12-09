import Link from "next/link";

export default function Footer() {
  return (
    <footer className="border-t border-white/[0.08] bg-[#04070e] text-slate-400 text-sm">
      <div className="mx-auto max-w-5xl px-4 py-12 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-6">
          <div className="flex items-start gap-3">
            <span
              aria-label="Solo para mayores de 18 años"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-amber-400/50 bg-amber-400/10 text-xs font-extrabold text-amber-300"
            >
              +18
            </span>
            <div className="space-y-1">
              <p className="font-bold text-white">
                CasinoRank<span className="text-sky-400">Bet</span>
              </p>
              <p className="text-xs text-slate-400">
                Comparador independiente de casinos online, pagos locales (CLP) y bonos verificados.
              </p>
              <p className="text-xs text-slate-400">
                Contacto editorial y afiliados:{" "}
                <a
                  href="mailto:contacto@casinorankbet.com"
                  className="text-sky-400 hover:text-sky-300 underline"
                >
                  contacto@casinorankbet.com
                </a>
              </p>
            </div>
          </div>

          <nav
            aria-label="Enlaces legales y de confianza"
            className="flex flex-wrap gap-x-5 gap-y-2 text-xs sm:justify-end"
          >
            <Link href="/" className="hover:text-white transition-colors">
              Inicio
            </Link>
            <Link href="/chile" className="hover:text-white transition-colors">
              Chile (CLP)
            </Link>
            <Link href="/casinos" className="hover:text-white transition-colors">
              Reseñas
            </Link>
            <Link href="/metodologia" className="hover:text-white transition-colors">
              Metodología
            </Link>
            <Link href="/juego-responsable" className="hover:text-white transition-colors">
              Juego Responsable
            </Link>
            <Link href="/politica-privacidad" className="hover:text-white transition-colors">
              Privacidad
            </Link>
            <Link href="/terminos" className="hover:text-white transition-colors">
              Términos
            </Link>
            <Link href="/contacto" className="hover:text-white transition-colors">
              Contacto
            </Link>
          </nav>
        </div>

        <div className="space-y-2.5 border-t border-white/[0.06] pt-6 text-xs leading-relaxed text-slate-500">
          <p>
            <strong className="text-slate-300">Aviso de Juego Responsable (+18):</strong>{" "}
            El acceso y participación en juegos de azar online está estrictamente prohibido para
            menores de 18 años. Juega con responsabilidad, establece límites de depósito y apuesta
            únicamente dinero destinado a entretenimiento. Si necesitas orientación gratuita y
            confidencial, visita nuestra sección de{" "}
            <Link href="/juego-responsable" className="text-slate-300 underline hover:text-sky-400">
              Juego Responsable
            </Link>
            .
          </p>
          <p>
            <strong className="text-slate-300">Descargo Editorial y Regulación en Chile:</strong>{" "}
            CasinoRankBet es un portal informativo independiente y no opera juegos de azar ni
            procesa pagos. Los operadores comparados operan bajo licencias internacionales
            verificables (como MGA, Curaçao GCB o EMTA); no atribuimos licencia local chilena a
            ningún operador mientras el proyecto de regulación de plataformas online siga en trámite
            legislativo en Chile.
          </p>
          <p>
            <strong className="text-slate-300">Transparencia de Afiliados:</strong>{" "}
            Algunos enlaces salientes hacia operadores son enlaces de afiliado y pueden generarnos
            una comisión sin costo adicional para ti. Consulta nuestra{" "}
            <Link href="/metodologia" className="text-slate-300 underline hover:text-sky-400">
              Metodología
            </Link>{" "}
            para conocer cómo evaluamos cada plataforma.
          </p>
          <p className="pt-2 text-slate-600">
            © 2026 CasinoRankBet. Todos los derechos reservados.
          </p>
        </div>
      </div>
    </footer>
  );
}
