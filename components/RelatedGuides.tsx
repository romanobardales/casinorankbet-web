import { cacheLife, cacheTag } from "next/cache";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { buildCanonicalPath, formatSlugLabel, unwrapRelation } from "@/lib/site";

type RelationEntity = {
  slug: string;
  name: string;
};

type SeoGuideRow = {
  h1_title: string | null;
  countries: RelationEntity | RelationEntity[];
  payment_methods: RelationEntity | RelationEntity[];
  game_types: RelationEntity | RelationEntity[];
  bonus_types: RelationEntity | RelationEntity[];
};

type RelatedGuideItem = {
  href: string;
  h1_title: string;
  payment: RelationEntity;
  game: RelationEntity;
  bonus: RelationEntity;
};

type RelatedGuidesProps = {
  countrySlug: string;
  paymentSlug: string;
  paymentName?: string;
  gameSlug: string;
  gameName?: string;
  bonusSlug: string;
};

type RelatedGuidesResult = {
  samePayment: RelatedGuideItem[];
  sameGame: RelatedGuideItem[];
  resolvedPaymentName: string;
  resolvedGameName: string;
};

async function getRelatedGuides({
  countrySlug,
  paymentSlug,
  paymentName,
  gameSlug,
  gameName,
  bonusSlug,
}: RelatedGuidesProps): Promise<RelatedGuidesResult> {
  "use cache";
  cacheLife("hours");
  cacheTag("seo-guides", `seo-guides:${countrySlug}`);

  const { data } = await supabase
    .from("seo_content")
    .select(`
      h1_title,
      countries!inner(slug, name),
      payment_methods!inner(slug, name),
      game_types!inner(slug, name),
      bonus_types!inner(slug, name)
    `)
    .eq("countries.slug", countrySlug)
    .limit(500);

  const rows = (data as SeoGuideRow[] | null) ?? [];
  const currentHref = buildCanonicalPath(countrySlug, paymentSlug, gameSlug, bonusSlug);

  const normalized: RelatedGuideItem[] = [];
  for (const row of rows) {
    const country = unwrapRelation(row.countries);
    const payment = unwrapRelation(row.payment_methods);
    const game = unwrapRelation(row.game_types);
    const bonus = unwrapRelation(row.bonus_types);

    if (!country?.slug || !payment?.slug || !game?.slug || !bonus?.slug) {
      continue;
    }

    const href = buildCanonicalPath(country.slug, payment.slug, game.slug, bonus.slug);
    if (href === currentHref) continue;

    normalized.push({
      href,
      h1_title:
        row.h1_title?.trim() ||
        `Casinos en ${country.name} con ${payment.name} para ${game.name} (${bonus.name})`,
      payment: {
        slug: payment.slug.toLowerCase(),
        name: payment.name?.trim() || formatSlugLabel(payment.slug),
      },
      game: {
        slug: game.slug.toLowerCase(),
        name: game.name?.trim() || formatSlugLabel(game.slug),
      },
      bonus: {
        slug: bonus.slug.toLowerCase(),
        name: bonus.name?.trim() || formatSlugLabel(bonus.slug),
      },
    });
  }

  // Bloque 1: exactamente 3 guías del mismo método de pago.
  // Prioriza otros juegos (para abrir el grafo interno) y mismo bono como relevancia directa.
  const samePayment = normalized
    .filter((item) => item.payment.slug === paymentSlug)
    .sort((a, b) => {
      const aOtherGame = a.game.slug !== gameSlug ? 1 : 0;
      const bOtherGame = b.game.slug !== gameSlug ? 1 : 0;
      if (bOtherGame !== aOtherGame) return bOtherGame - aOtherGame;

      const aSameBonus = a.bonus.slug === bonusSlug ? 1 : 0;
      const bSameBonus = b.bonus.slug === bonusSlug ? 1 : 0;
      if (bSameBonus !== aSameBonus) return bSameBonus - aSameBonus;

      return a.href.localeCompare(b.href);
    })
    .slice(0, 3);

  const usedHrefs = new Set(samePayment.map((item) => item.href));

  // Bloque 2: exactamente 3 guías del mismo juego sin repetir URLs del bloque 1.
  // Prioriza otros métodos de pago para conectar todos los pagos disponibles.
  const sameGame = normalized
    .filter((item) => item.game.slug === gameSlug && !usedHrefs.has(item.href))
    .sort((a, b) => {
      const aOtherPayment = a.payment.slug !== paymentSlug ? 1 : 0;
      const bOtherPayment = b.payment.slug !== paymentSlug ? 1 : 0;
      if (bOtherPayment !== aOtherPayment) return bOtherPayment - aOtherPayment;

      const aSameBonus = a.bonus.slug === bonusSlug ? 1 : 0;
      const bSameBonus = b.bonus.slug === bonusSlug ? 1 : 0;
      if (bSameBonus !== aSameBonus) return bSameBonus - aSameBonus;

      return a.href.localeCompare(b.href);
    })
    .slice(0, 3);

  return {
    samePayment,
    sameGame,
    resolvedPaymentName:
      paymentName?.trim() ||
      samePayment[0]?.payment.name ||
      formatSlugLabel(paymentSlug),
    resolvedGameName:
      gameName?.trim() ||
      sameGame[0]?.game.name ||
      formatSlugLabel(gameSlug),
  };
}

function RelatedGuideGroup({
  title,
  guides,
}: {
  title: string;
  guides: RelatedGuideItem[];
}) {
  if (guides.length === 0) return null;

  return (
    <div className="space-y-3">
      <h3 className="text-base font-bold text-slate-200">{title}</h3>
      <ul className="grid gap-3 grid-cols-1 sm:grid-cols-3">
        {guides.map((guide) => (
          <li key={guide.href} className="min-w-0">
            <Link
              href={guide.href}
              className="group flex h-full flex-col justify-between bg-slate-900 border border-slate-800 hover:border-emerald-500/60 rounded-xl p-4 transition"
            >
              <div>
                <div className="text-[11px] uppercase tracking-wider text-emerald-400 font-semibold mb-1.5">
                  {guide.payment.name} · {guide.game.name}
                </div>
                <p className="text-sm font-bold text-white group-hover:text-emerald-300 transition-colors leading-snug mb-3">
                  {guide.h1_title}
                </p>
              </div>
              <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-slate-800/70 text-xs">
                <span className="text-slate-400 truncate">{guide.bonus.name}</span>
                <span className="text-emerald-400 font-medium shrink-0">Ver →</span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default async function RelatedGuides(props: RelatedGuidesProps) {
  const { samePayment, sameGame, resolvedPaymentName, resolvedGameName } =
    await getRelatedGuides(props);

  if (samePayment.length === 0 && sameGame.length === 0) return null;

  return (
    <nav
      aria-label="Guías relacionadas"
      className="mt-14 pt-10 border-t border-slate-800 space-y-6"
    >
      <div>
        <h2 className="text-2xl font-bold text-white mb-1.5">Guías relacionadas</h2>
        <p className="text-sm text-slate-400">
          Compara alternativas verificadas con el mismo método de pago o el mismo juego.
        </p>
      </div>

      <div className="space-y-6">
        <RelatedGuideGroup
          title={`Más guías con ${resolvedPaymentName}`}
          guides={samePayment}
        />
        <RelatedGuideGroup
          title={`Más guías de ${resolvedGameName}`}
          guides={sameGame}
        />
      </div>
    </nav>
  );
}
