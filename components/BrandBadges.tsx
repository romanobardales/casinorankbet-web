import Link from "next/link";

type CasinoVisualTheme = {
  initials: string;
  gradient: string;
  ring: string;
};

const CASINO_THEMES: Record<string, CasinoVisualTheme> = {
  betano: {
    initials: "BT",
    gradient: "from-orange-500 to-amber-500 text-slate-950",
    ring: "ring-orange-400/40",
  },
  stake: {
    initials: "ST",
    gradient: "from-blue-600 to-sky-400 text-white",
    ring: "ring-sky-400/40",
  },
  coolbet: {
    initials: "CB",
    gradient: "from-sky-500 to-emerald-400 text-slate-950",
    ring: "ring-sky-400/40",
  },
  betsson: {
    initials: "BS",
    gradient: "from-orange-600 to-orange-400 text-white",
    ring: "ring-orange-400/40",
  },
  jugabet: {
    initials: "JB",
    gradient: "from-rose-600 to-red-500 text-white",
    ring: "ring-rose-400/40",
  },
};

type PaymentVisualTheme = {
  dot: string;
  badge: string;
};

const PAYMENT_THEMES: Record<string, PaymentVisualTheme> = {
  webpay: {
    dot: "bg-sky-400",
    badge: "bg-sky-500/12 text-sky-200 border-sky-400/25",
  },
  "cuenta-rut": {
    dot: "bg-amber-400",
    badge: "bg-amber-500/12 text-amber-200 border-amber-400/25",
  },
  mach: {
    dot: "bg-violet-400",
    badge: "bg-violet-500/15 text-violet-200 border-violet-400/30",
  },
  tenpo: {
    dot: "bg-teal-300",
    badge: "bg-teal-500/12 text-teal-200 border-teal-400/25",
  },
  khipu: {
    dot: "bg-indigo-400",
    badge: "bg-indigo-500/15 text-indigo-200 border-indigo-400/30",
  },
  usdt: {
    dot: "bg-emerald-400",
    badge: "bg-emerald-500/12 text-emerald-200 border-emerald-400/25",
  },
};

export function CasinoAvatar({
  slug,
  name,
  size = "md",
}: {
  slug: string;
  name: string;
  size?: "sm" | "md" | "lg";
}) {
  const key = slug.toLowerCase();
  const theme = CASINO_THEMES[key] ?? {
    initials: name.slice(0, 2).toUpperCase(),
    gradient: "from-slate-600 to-slate-500 text-white",
    ring: "ring-white/15",
  };

  const sizeClass =
    size === "sm"
      ? "h-9 w-9 text-xs rounded-lg"
      : size === "lg"
        ? "h-14 w-14 text-lg rounded-2xl"
        : "h-11 w-11 text-sm rounded-xl";

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center bg-gradient-to-br font-black tracking-tight ring-1 shadow-md ${theme.gradient} ${theme.ring} ${sizeClass}`}
    >
      {theme.initials}
    </span>
  );
}

export function PaymentBadge({
  slug,
  name,
  href,
}: {
  slug: string;
  name: string;
  href?: string;
}) {
  const theme = PAYMENT_THEMES[slug.toLowerCase()] ?? {
    dot: "bg-slate-400",
    badge: "bg-slate-800/80 text-slate-200 border-white/10",
  };

  const content = (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${theme.badge} ${
        href ? "hover:brightness-115" : ""
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${theme.dot}`} />
      <span>{name}</span>
    </span>
  );

  if (href) {
    return <Link href={href}>{content}</Link>;
  }

  return content;
}

export function ScorePill({
  score,
  href = "/metodologia",
}: {
  score: number;
  href?: string;
}) {
  const inner = (
    <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/35 bg-amber-400/10 px-2.5 py-1 text-xs font-bold text-amber-200 hover:border-amber-300/60 transition">
      <span className="text-amber-400" aria-hidden="true">
        ★
      </span>
      <span className="font-num text-white">{score.toFixed(1)}</span>
      <span className="text-amber-300/70 font-normal">/10</span>
    </span>
  );

  return (
    <Link href={href} title="Ver metodología del CasinoRank Score">
      {inner}
    </Link>
  );
}

export function TrustStrip() {
  const items = [
    "Verificado en CLP",
    "Licencias extranjeras auditadas",
    "Rutas reales de retiro",
    "+18 Juego Responsable",
  ];

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-400">
      {items.map((item) => (
        <span key={item} className="inline-flex items-center gap-1.5">
          <span className="text-sky-400 font-bold" aria-hidden="true">
            ✓
          </span>
          <span>{item}</span>
        </span>
      ))}
    </div>
  );
}
