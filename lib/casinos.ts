import { cacheLife, cacheTag } from "next/cache";
import { supabase } from "@/lib/supabase";
import { unwrapRelation } from "@/lib/site";

export type PaymentRouteInfo = {
  paymentSlug: string;
  supportsDeposit: boolean;
  supportsWithdrawal: boolean;
  minDepositLocal: number | null;
  minWithdrawalLocal: number | null;
  withdrawalEtaHours: number | null;
  notes: string | null;
};

export type CasinoOfferInfo = {
  bonusSlug: string;
  headline: string;
  matchPct: number;
  maxBonusLocal: number;
  minDepositLocal: number;
  wageringMultiplier: number;
  validDays: number | null;
  gameContribution: Record<string, number>;
};

export type EnrichedCasino = {
  id: string;
  slug: string;
  name: string;
  rating: number;
  casinoRankScore: number;
  licenseAuthority: string | null;
  licenseNumber: string | null;
  bonusText: string;
  highlights: string[];
  paymentRoute: PaymentRouteInfo | null;
  supportsRequestedPayment: boolean;
  offer: CasinoOfferInfo | null;
  isExactBonusMatch: boolean;
};

export type GuideCasinosResult = {
  casinos: EnrichedCasino[];
  exactBonusOfferCount: number;
  compatiblePaymentCount: number;
};

type RawCasinoRow = {
  id: string;
  slug: string;
  name: string;
  rating: number | string | null;
  bonus_text: string | null;
  highlights: string | null;
  license_authority: string | null;
  license_number: string | null;
  affiliate_status: string | null;
  rating_withdrawal: number | string | null;
  rating_payments: number | string | null;
  rating_bonuses: number | string | null;
  rating_games: number | string | null;
};

type RawPaymentMethodRow = {
  casino_id: string;
  supports_deposit: boolean;
  supports_withdrawal: boolean;
  min_deposit_local: number | null;
  min_withdrawal_local: number | null;
  withdrawal_eta_hours: number | null;
  notes: string | null;
  payment_methods: { slug: string } | { slug: string }[];
  countries: { slug: string } | { slug: string }[];
};

type RawOfferRow = {
  casino_id: string;
  headline: string;
  match_pct: number | null;
  max_bonus_local: number | null;
  min_deposit_local: number | null;
  wagering_multiplier: number | string | null;
  valid_days: number | null;
  game_contribution_json: Record<string, number> | null;
  bonus_types: { slug: string } | { slug: string }[];
  countries: { slug: string } | { slug: string }[];
};

export function formatCLP(amount: number | null | undefined): string {
  if (amount == null || Number.isNaN(amount)) return "—";
  return `$${new Intl.NumberFormat("es-CL").format(Math.round(amount))} CLP`;
}

export function computeCasinoRankScore(row: RawCasinoRow): number {
  const w = Number(row.rating_withdrawal);
  const p = Number(row.rating_payments);
  const b = Number(row.rating_bonuses);
  const g = Number(row.rating_games);

  if (
    Number.isFinite(w) &&
    Number.isFinite(p) &&
    Number.isFinite(b) &&
    Number.isFinite(g) &&
    w > 0 &&
    p > 0 &&
    b > 0 &&
    g > 0
  ) {
    const weighted = w * 0.3 + p * 0.25 + b * 0.25 + g * 0.2;
    return Math.round(weighted * 10) / 10;
  }

  const baseRating = Number(row.rating ?? 4.5);
  return Math.round(Math.min(10, Math.max(0, baseRating * 2)) * 10) / 10;
}

export async function getEnrichedCasinosForGuide(
  countrySlug: string,
  paymentSlug: string | null = null,
  bonusSlug: string | null = null
): Promise<GuideCasinosResult> {
  "use cache";
  cacheLife("hours");
  cacheTag(
    "casinos",
    "casino-payments",
    "casino-offers",
    `guide-casinos:${countrySlug}:${paymentSlug ?? "all"}:${bonusSlug ?? "all"}`
  );

  const [{ data: casinosRaw }, { data: paymentsRaw }, { data: offersRaw }] =
    await Promise.all([
      supabase.from("casinos").select("*").order("rating", { ascending: false }).limit(20),
      supabase
        .from("casino_payment_methods")
        .select(`
          casino_id,
          supports_deposit,
          supports_withdrawal,
          min_deposit_local,
          min_withdrawal_local,
          withdrawal_eta_hours,
          notes,
          payment_methods!inner(slug),
          countries!inner(slug)
        `)
        .eq("countries.slug", countrySlug),
      supabase
        .from("casino_offers")
        .select(`
          casino_id,
          headline,
          match_pct,
          max_bonus_local,
          min_deposit_local,
          wagering_multiplier,
          valid_days,
          game_contribution_json,
          bonus_types!inner(slug),
          countries!inner(slug)
        `)
        .eq("countries.slug", countrySlug)
        .eq("is_active", true),
    ]);

  const activeCasinos = ((casinosRaw as RawCasinoRow[] | null) ?? []).filter(
    (c) => c.affiliate_status?.toLowerCase() !== "paused"
  );

  const paymentsByCasino = new Map<string, PaymentRouteInfo[]>();
  for (const row of (paymentsRaw as RawPaymentMethodRow[] | null) ?? []) {
    const pm = unwrapRelation(row.payment_methods);
    if (!pm?.slug) continue;
    const list = paymentsByCasino.get(row.casino_id) ?? [];
    list.push({
      paymentSlug: pm.slug.toLowerCase(),
      supportsDeposit: Boolean(row.supports_deposit),
      supportsWithdrawal: Boolean(row.supports_withdrawal),
      minDepositLocal: row.min_deposit_local,
      minWithdrawalLocal: row.min_withdrawal_local,
      withdrawalEtaHours: row.withdrawal_eta_hours,
      notes: row.notes,
    });
    paymentsByCasino.set(row.casino_id, list);
  }

  const offersByCasino = new Map<string, CasinoOfferInfo[]>();
  for (const row of (offersRaw as RawOfferRow[] | null) ?? []) {
    const bt = unwrapRelation(row.bonus_types);
    if (!bt?.slug) continue;
    const list = offersByCasino.get(row.casino_id) ?? [];
    list.push({
      bonusSlug: bt.slug.toLowerCase(),
      headline: row.headline,
      matchPct: row.match_pct ?? 100,
      maxBonusLocal: row.max_bonus_local ?? 200000,
      minDepositLocal: row.min_deposit_local ?? 5000,
      wageringMultiplier: Number(row.wagering_multiplier ?? 30),
      validDays: row.valid_days,
      gameContribution:
        row.game_contribution_json ?? {
          tragamonedas: 100,
          aviator: 10,
          "ruleta-en-vivo": 10,
          plinko: 0,
        },
    });
    offersByCasino.set(row.casino_id, list);
  }

  let exactBonusOfferCount = 0;
  let compatiblePaymentCount = 0;

  const enriched: EnrichedCasino[] = activeCasinos.map((row) => {
    const casinoPayments = paymentsByCasino.get(row.id) ?? [];
    const matchedPayment = paymentSlug
      ? casinoPayments.find((p) => p.paymentSlug === paymentSlug) ?? null
      : casinoPayments[0] ?? null;

    if (matchedPayment) compatiblePaymentCount += 1;

    const casinoOffers = offersByCasino.get(row.id) ?? [];
    const exactOffer = bonusSlug
      ? casinoOffers.find((o) => o.bonusSlug === bonusSlug) ?? null
      : casinoOffers.find((o) => o.bonusSlug === "bienvenida") ??
        casinoOffers[0] ??
        null;

    if (exactOffer) exactBonusOfferCount += 1;

    const fallbackOffer =
      exactOffer ??
      casinoOffers.find((o) => o.bonusSlug === "bienvenida") ??
      casinoOffers[0] ??
      null;

    const highlights = row.highlights
      ? row.highlights
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean)
      : ["Licencia internacional", "Pagos en CLP"];

    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      rating: Number(row.rating ?? 4.7),
      casinoRankScore: computeCasinoRankScore(row),
      licenseAuthority: row.license_authority?.trim() || null,
      licenseNumber: row.license_number?.trim() || null,
      bonusText:
        fallbackOffer?.headline ||
        row.bonus_text ||
        "Bono de bienvenida verificado para nuevos jugadores",
      highlights,
      paymentRoute: matchedPayment,
      supportsRequestedPayment: paymentSlug ? matchedPayment !== null : true,
      offer: fallbackOffer,
      isExactBonusMatch: bonusSlug ? exactOffer !== null : fallbackOffer !== null,
    };
  });

  // Ranking contextual para maximizar conversión:
  // 1) Soporta el método de pago exacto de la página
  // 2) Tiene oferta activa para el tipo de bono exacto
  // 3) Mayor CasinoRank Score
  enriched.sort((a, b) => {
    const payDiff =
      Number(b.supportsRequestedPayment) - Number(a.supportsRequestedPayment);
    if (payDiff !== 0) return payDiff;

    const offerDiff =
      Number(b.isExactBonusMatch) - Number(a.isExactBonusMatch);
    if (offerDiff !== 0) return offerDiff;

    return b.casinoRankScore - a.casinoRankScore;
  });

  return {
    casinos: enriched,
    exactBonusOfferCount,
    compatiblePaymentCount,
  };
}
