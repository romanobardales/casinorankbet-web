import { cacheLife, cacheTag } from "next/cache";
import { supabase } from "@/lib/supabase";
import { formatSlugLabel, unwrapRelation } from "@/lib/site";

export type PaymentRouteInfo = {
  paymentSlug: string;
  paymentName: string;
  supportsDeposit: boolean;
  supportsWithdrawal: boolean;
  minDepositLocal: number | null;
  minWithdrawalLocal: number | null;
  withdrawalEtaHours: number | null;
  notes: string | null;
};

export type CasinoOfferInfo = {
  bonusSlug: string;
  bonusName: string;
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
  affiliateStatus: string;
  licenseAuthority: string | null;
  licenseNumber: string | null;
  bonusText: string;
  highlights: string[];
  paymentRoute: PaymentRouteInfo | null;
  supportsRequestedPayment: boolean;
  offer: CasinoOfferInfo | null;
  isExactBonusMatch: boolean;
};

export type CasinoFullProfile = {
  id: string;
  slug: string;
  name: string;
  rating: number;
  casinoRankScore: number;
  affiliateStatus: string;
  ratingWithdrawal: number;
  ratingPayments: number;
  ratingBonuses: number;
  ratingGames: number;
  licenseAuthority: string | null;
  licenseNumber: string | null;
  bonusText: string;
  highlights: string[];
  updatedAt: string | null;
  paymentRoutes: PaymentRouteInfo[];
  offers: CasinoOfferInfo[];
  primaryOffer: CasinoOfferInfo | null;
  fastestWithdrawalHours: number | null;
  lowestMinDeposit: number | null;
  pros: string[];
  cons: string[];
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
  updated_at?: string | null;
};

type RawPaymentMethodRow = {
  casino_id: string;
  supports_deposit: boolean;
  supports_withdrawal: boolean;
  min_deposit_local: number | null;
  min_withdrawal_local: number | null;
  withdrawal_eta_hours: number | null;
  notes: string | null;
  payment_methods: { slug: string; name: string } | { slug: string; name: string }[];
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
  bonus_types: { slug: string; name: string } | { slug: string; name: string }[];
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

export function buildCanonicalCompareSlug(slugA: string, slugB: string): string {
  const [first, second] = [slugA.toLowerCase(), slugB.toLowerCase()].sort();
  return `${first}-vs-${second}`;
}

export function parseCompareSlug(pair: string): [string, string] | null {
  const parts = pair.toLowerCase().split("-vs-").filter(Boolean);
  if (parts.length !== 2 || parts[0] === parts[1]) return null;
  return [parts[0], parts[1]];
}

async function fetchBaseCountryCasinoData(countrySlug: string) {
  const [{ data: casinosRaw }, { data: paymentsRaw }, { data: offersRaw }] =
    await Promise.all([
      supabase.from("casinos").select("*").order("rating", { ascending: false }).limit(30),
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
          payment_methods!inner(slug, name),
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
          bonus_types!inner(slug, name),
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
      paymentName: pm.name?.trim() || formatSlugLabel(pm.slug),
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
      bonusName: bt.name?.trim() || formatSlugLabel(bt.slug),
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
          mines: 10,
          spaceman: 10,
        },
    });
    offersByCasino.set(row.casino_id, list);
  }

  return { activeCasinos, paymentsByCasino, offersByCasino };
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

  const { activeCasinos, paymentsByCasino, offersByCasino } =
    await fetchBaseCountryCasinoData(countrySlug);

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
      affiliateStatus: (row.affiliate_status ?? "active").toLowerCase(),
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

  // Ranking contextual orientado a conversión + monetización:
  // 1) Soporta el método de pago exacto de la página
  // 2) Enlace de afiliación activo (maximiza monetización directa)
  // 3) Tiene oferta activa para el tipo de bono exacto
  // 4) Mayor CasinoRank Score
  enriched.sort((a, b) => {
    const payDiff =
      Number(b.supportsRequestedPayment) - Number(a.supportsRequestedPayment);
    if (payDiff !== 0) return payDiff;

    const activeDiff =
      Number(b.affiliateStatus === "active") -
      Number(a.affiliateStatus === "active");
    if (activeDiff !== 0) return activeDiff;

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

function buildProsAndCons(
  row: RawCasinoRow,
  paymentRoutes: PaymentRouteInfo[],
  primaryOffer: CasinoOfferInfo | null
): { pros: string[]; cons: string[] } {
  const pros: string[] = [];
  const cons: string[] = [];

  if (row.license_authority) {
    pros.push(
      `Licencia extranjera verificable (${row.license_authority}${row.license_number ? ` · ${row.license_number}` : ""}).`
    );
  }

  const localNames = paymentRoutes.map((p) => p.paymentName);
  if (localNames.length >= 3) {
    pros.push(`Amplia cobertura local en Chile: ${localNames.join(", ")}.`);
  } else if (localNames.includes("USDT")) {
    pros.push("Retiros cripto en USDT con acreditación ultrarrápida (habitualmente bajo 1 hora).");
  }

  const fastest = paymentRoutes
    .map((p) => p.withdrawalEtaHours)
    .filter((h): h is number => h !== null);
  if (fastest.length > 0 && Math.min(...fastest) <= 12) {
    pros.push(`Tiempos de retiro destacados desde ~${Math.min(...fastest)} hora(s).`);
  }

  if (primaryOffer && primaryOffer.wageringMultiplier <= 25) {
    pros.push(
      `Rollover de bienvenida competitivo (${primaryOffer.wageringMultiplier}x) con depósito mínimo de ${formatCLP(primaryOffer.minDepositLocal)}.`
    );
  } else if (primaryOffer) {
    cons.push(
      `Rollover de bienvenida exigente (${primaryOffer.wageringMultiplier}x); conviene liberarlo en tragamonedas (100% aporte).`
    );
  }

  if (!paymentRoutes.some((p) => p.paymentSlug === "usdt")) {
    cons.push("Enfocado en banca tradicional CLP; no orientado a retiros en criptomonedas (USDT).");
  }
  if (!paymentRoutes.some((p) => p.paymentSlug === "webpay")) {
    cons.push("Enfocado en cripto (USDT); no admite recargas directas con WebPay o CuentaRUT.");
  }
  if (paymentRoutes.some((p) => p.paymentSlug === "webpay" && !p.supportsWithdrawal)) {
    cons.push("WebPay solo sirve para depositar: los retiros requieren transferencia bancaria o CuentaRUT.");
  }

  if (pros.length < 3) {
    pros.push("Plataforma optimizada para dispositivos móviles en Chile (360px–390px).");
  }
  if (cons.length < 2) {
    cons.push("Requiere verificación de identidad (KYC) antes de procesar el primer retiro.");
  }

  return { pros: pros.slice(0, 4), cons: cons.slice(0, 3) };
}

export async function getAllCasinoProfiles(
  countrySlug = "chile"
): Promise<CasinoFullProfile[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("casinos", "casino-payments", "casino-offers", `casino-profiles:${countrySlug}`);

  const { activeCasinos, paymentsByCasino, offersByCasino } =
    await fetchBaseCountryCasinoData(countrySlug);

  const profiles: CasinoFullProfile[] = activeCasinos.map((row) => {
    const paymentRoutes = (paymentsByCasino.get(row.id) ?? []).sort((a, b) =>
      a.paymentName.localeCompare(b.paymentName, "es")
    );
    const offers = offersByCasino.get(row.id) ?? [];
    const primaryOffer =
      offers.find((o) => o.bonusSlug === "bienvenida") ?? offers[0] ?? null;

    const etas = paymentRoutes
      .map((p) => p.withdrawalEtaHours)
      .filter((h): h is number => h !== null);
    const minDeps = paymentRoutes
      .map((p) => p.minDepositLocal)
      .filter((m): m is number => m !== null);

    const score = computeCasinoRankScore(row);
    const fallbackSub = Math.round(score * 10) / 10;
    const { pros, cons } = buildProsAndCons(row, paymentRoutes, primaryOffer);

    return {
      id: row.id,
      slug: row.slug.toLowerCase(),
      name: row.name,
      rating: Number(row.rating ?? 4.7),
      casinoRankScore: score,
      affiliateStatus: (row.affiliate_status ?? "active").toLowerCase(),
      ratingWithdrawal: Number(row.rating_withdrawal) || fallbackSub,
      ratingPayments: Number(row.rating_payments) || fallbackSub,
      ratingBonuses: Number(row.rating_bonuses) || fallbackSub,
      ratingGames: Number(row.rating_games) || fallbackSub,
      licenseAuthority: row.license_authority?.trim() || null,
      licenseNumber: row.license_number?.trim() || null,
      bonusText:
        primaryOffer?.headline ||
        row.bonus_text ||
        "Bono de bienvenida verificado para nuevos jugadores",
      highlights: row.highlights
        ? row.highlights
            .split(",")
            .map((h) => h.trim())
            .filter(Boolean)
        : ["Licencia internacional", "Pagos en CLP"],
      updatedAt: row.updated_at ?? null,
      paymentRoutes,
      offers,
      primaryOffer,
      fastestWithdrawalHours: etas.length > 0 ? Math.min(...etas) : null,
      lowestMinDeposit: minDeps.length > 0 ? Math.min(...minDeps) : primaryOffer?.minDepositLocal ?? null,
      pros,
      cons,
    };
  });

  return profiles.sort((a, b) => b.casinoRankScore - a.casinoRankScore);
}

export async function getCasinoProfileBySlug(
  slug: string,
  countrySlug = "chile"
): Promise<CasinoFullProfile | null> {
  const all = await getAllCasinoProfiles(countrySlug);
  return all.find((c) => c.slug === slug.toLowerCase()) ?? null;
}

export function getCanonicalComparePairs(slugs: string[]): Array<{
  pairSlug: string;
  leftSlug: string;
  rightSlug: string;
}> {
  const unique = Array.from(new Set(slugs.map((s) => s.toLowerCase()))).sort();
  const pairs: Array<{ pairSlug: string; leftSlug: string; rightSlug: string }> = [];

  for (let i = 0; i < unique.length; i++) {
    for (let j = i + 1; j < unique.length; j++) {
      pairs.push({
        pairSlug: `${unique[i]}-vs-${unique[j]}`,
        leftSlug: unique[i],
        rightSlug: unique[j],
      });
    }
  }

  return pairs;
}
