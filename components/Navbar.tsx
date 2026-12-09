import Link from "next/link";

export default function Navbar() {
  return (
    <nav className="sticky top-0 z-50 bg-slate-950/90 backdrop-blur-md border-b border-slate-800/80">
      <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2 group">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-400 text-slate-950 font-black text-sm">
            CR
          </span>
          <span className="text-lg font-extrabold tracking-tight text-white">
            CasinoRank<span className="text-emerald-400">Bet</span>
          </span>
        </Link>

        <div className="flex items-center gap-3.5 sm:gap-5">
          <Link
            href="/"
            className="text-sm font-medium text-slate-300 hover:text-emerald-400 transition-colors"
          >
            Guías
          </Link>
          <Link
            href="/casinos"
            className="text-sm font-medium text-slate-300 hover:text-emerald-400 transition-colors"
          >
            Reseñas
          </Link>
          <Link
            href="/metodologia"
            className="hidden sm:inline text-sm font-medium text-slate-300 hover:text-emerald-400 transition-colors"
          >
            Metodología
          </Link>
          <span className="hidden md:inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1 rounded-full">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            +18 · Juego Responsable
          </span>
        </div>
      </div>
    </nav>
  );
}