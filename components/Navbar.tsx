import Link from "next/link";

export default function Navbar() {
  return (
    <nav className="sticky top-0 z-40 bg-[#060a13]/85 backdrop-blur-xl border-b border-white/[0.08]">
      <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 group shrink-0">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-400 text-slate-950 font-black text-xs shadow-md shadow-emerald-500/20">
            CR
          </span>
          <span className="text-base sm:text-lg font-extrabold tracking-tight text-white">
            CasinoRank<span className="text-sky-400">Bet</span>
          </span>
        </Link>

        <div className="flex items-center gap-3.5 sm:gap-5">
          <Link
            href="/chile"
            className="text-xs sm:text-sm font-medium text-slate-300 hover:text-white transition-colors"
          >
            Chile CLP
          </Link>
          <Link
            href="/casinos"
            className="text-xs sm:text-sm font-medium text-slate-300 hover:text-white transition-colors"
          >
            Reseñas
          </Link>
          <Link
            href="/metodologia"
            className="hidden sm:inline text-sm font-medium text-slate-300 hover:text-white transition-colors"
          >
            Metodología
          </Link>
          <span className="hidden md:inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-300 bg-white/[0.04] border border-white/10 px-2.5 py-1 rounded-full">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
            +18 · Juego Responsable
          </span>
        </div>
      </div>
    </nav>
  );
}
