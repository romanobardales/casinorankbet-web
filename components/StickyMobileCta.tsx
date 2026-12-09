"use client";

import { useEffect, useState } from "react";

type StickyMobileCtaProps = {
  casinoSlug: string;
  casinoName: string;
  score: number;
  headline: string;
  ctaLabel: string;
  canonicalPath: string;
};

export default function StickyMobileCta({
  casinoSlug,
  casinoName,
  score,
  headline,
  ctaLabel,
  canonicalPath,
}: StickyMobileCtaProps) {
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 280);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (dismissed || !visible) return null;

  const href = `/out/${casinoSlug}?from=${encodeURIComponent(canonicalPath)}&slot=sticky_mobile`;

  return (
    <aside
      aria-label="Mejor oferta recomendada"
      className="sm:hidden fixed inset-x-0 bottom-0 z-50 border-t border-white/15 bg-[#080e1c]/95 backdrop-blur-xl px-3.5 py-2.5 shadow-[0_-10px_30px_rgba(0,0,0,0.65)]"
    >
      <div className="mx-auto flex max-w-lg items-center gap-2.5">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-extrabold text-white truncate">
              #1 {casinoName}
            </span>
            <span className="font-num text-[11px] font-bold text-amber-300 shrink-0">
              ★ {score.toFixed(1)}
            </span>
          </div>
          <p className="text-[11px] text-slate-300 truncate">{headline}</p>
        </div>

        <a
          href={href}
          target="_blank"
          rel="nofollow sponsored noopener noreferrer"
          className="cta-primary inline-flex shrink-0 items-center justify-center rounded-xl px-3.5 py-2.5 text-xs whitespace-nowrap"
        >
          {ctaLabel}
        </a>

        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Cerrar barra de oferta"
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white text-xs cursor-pointer"
        >
          ✕
        </button>
      </div>
    </aside>
  );
}
