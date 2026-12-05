import { supabase } from "@/lib/supabase";
import GuidesExplorer, { type GuideItem } from "@/components/GuidesExplorer";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "CasinoRankBet | Guías de Casinos, Bonos y Pagos Verificados",
  description:
    "Compara los mejores casinos online por país, método de pago, juego y tipo de bono. Guías actualizadas y enlaces verificados.",
  alternates: {
    canonical: "/",
  },
};

type SeoGuide = {
  h1_title: string;
  countries: { slug: string; name: string } | { slug: string; name: string }[];
  payment_methods: { slug: string; name: string } | { slug: string; name: string }[];
  game_types: { slug: string; name: string } | { slug: string; name: string }[];
  bonus_types: { slug: string; name: string } | { slug: string; name: string }[];
};

function unwrap<T>(val: T | T[]): T {
  return Array.isArray(val) ? val[0] : val;
}

async function getAllGuides(): Promise<GuideItem[]> {
  "use cache";

  const { data } = await supabase
    .from("seo_content")
    .select(`
      h1_title,
      countries!inner(slug, name),
      payment_methods!inner(slug, name),
      game_types!inner(slug, name),
      bonus_types!inner(slug, name)
    `)
    .limit(100);

  const raw = (data as SeoGuide[] | null) ?? [];

  return raw.map((guide) => {
    const country = unwrap(guide.countries);
    const payment = unwrap(guide.payment_methods);
    const game = unwrap(guide.game_types);
    const bonus = unwrap(guide.bonus_types);

    return {
      href: `/${country.slug}/${payment.slug}/${game.slug}/${bonus.slug}`,
      h1_title: guide.h1_title,
      countrySlug: country.slug,
      countryName: country.name,
      paymentSlug: payment.slug,
      paymentName: payment.name,
      gameSlug: game.slug,
      gameName: game.name,
      bonusSlug: bonus.slug,
      bonusName: bonus.name,
    };
  });
}

export default async function HomePage() {
  const guides = await getAllGuides();

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <header className="mb-10">
          <p className="text-xs uppercase tracking-widest text-emerald-400 font-semibold mb-2">
            Comparador actualizado
          </p>
          <h1 className="text-4xl md:text-5xl font-extrabold text-white mb-4 leading-tight">
            Guías de Casinos y Bonos Verificados
          </h1>
          <p className="text-slate-400 text-lg">
            Filtra por método de pago, juego y tipo de bono para encontrar las mejores plataformas verificadas.
          </p>
        </header>

        <GuidesExplorer guides={guides} />
      </div>
    </main>
  );
}