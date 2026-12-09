import { after, NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { SITE_URL } from "@/lib/site";

type RouteContext = {
  params: Promise<{ casino: string }>;
};

type CasinoRecord = {
  slug: string;
  affiliate_url?: string | null;
  base_affiliate_url?: string | null;
  subid_param?: string | null;
  affiliate_status?: string | null;
  rating?: number | null;
};

const REDIRECT_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  "X-Robots-Tag": "noindex, nofollow",
};

function getTelemetryClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (supabaseUrl && serviceRoleKey) {
    return createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }

  return supabase;
}

function sanitizeInternalPath(value: string | null): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return null;
  return trimmed.slice(0, 200);
}

function sanitizeSlot(value: string | null): string {
  if (!value) return "unknown";
  const cleaned = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "")
    .slice(0, 50);
  return cleaned || "unknown";
}

function resolveValidAffiliateUrl(casino: CasinoRecord | null | undefined): string | null {
  if (!casino) return null;
  const status = casino.affiliate_status?.toLowerCase();
  if (status === "paused" || status === "inactive") return null;

  const rawUrl = (casino.base_affiliate_url || casino.affiliate_url)?.trim();
  if (!rawUrl) return null;

  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function injectSubId(baseUrl: string, subidParam: string | null | undefined, clickId: string): string {
  const paramName = subidParam?.trim();
  if (!paramName) return baseUrl;

  try {
    const parsed = new URL(baseUrl);
    parsed.searchParams.set(paramName, clickId);
    return parsed.toString();
  } catch {
    return baseUrl;
  }
}

async function resolveTargetCasino(slug: string): Promise<{
  casino: CasinoRecord;
  affiliateUrl: string;
  usedFallback: boolean;
} | null> {
  const { data: primary } = await supabase
    .from("casinos")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  const primaryRecord = primary as CasinoRecord | null;
  const primaryUrl = resolveValidAffiliateUrl(primaryRecord);

  if (primaryRecord && primaryUrl) {
    return {
      casino: primaryRecord,
      affiliateUrl: primaryUrl,
      usedFallback: false,
    };
  }

  // Fallback controlado: redirigir al operador activo mejor valorado antes de perder el clic
  const { data: candidates } = await supabase
    .from("casinos")
    .select("*")
    .order("rating", { ascending: false })
    .limit(10);

  const list = (candidates as CasinoRecord[] | null) ?? [];
  for (const candidate of list) {
    if (candidate.slug === slug) continue;
    const candidateUrl = resolveValidAffiliateUrl(candidate);
    if (candidateUrl) {
      return {
        casino: candidate,
        affiliateUrl: candidateUrl,
        usedFallback: true,
      };
    }
  }

  return null;
}

export async function GET(request: NextRequest, context: RouteContext) {
  const { casino: rawSlug } = await context.params;
  const requestedSlug = rawSlug.trim().toLowerCase();

  const searchParams = request.nextUrl.searchParams;
  const fromParam = sanitizeInternalPath(searchParams.get("from"));
  const ctaSlot = sanitizeSlot(searchParams.get("slot"));

  const refererHeader = request.headers.get("referer");
  let refererPath: string | null = null;
  if (refererHeader) {
    try {
      refererPath = sanitizeInternalPath(new URL(refererHeader).pathname);
    } catch {
      refererPath = null;
    }
  }

  const sourcePath = fromParam ?? refererPath ?? "direct";
  const countryCode = request.headers.get("x-vercel-ip-country") ?? "UNKNOWN";
  const userAgent = request.headers.get("user-agent")?.slice(0, 255) ?? "UNKNOWN";
  const userAgentType = /mobile|android|iphone|ipad|ipod/i.test(userAgent)
    ? "mobile"
    : "desktop";

  const resolved = await resolveTargetCasino(requestedSlug);

  // Si no hay ningún operador activo con enlace configurado, volver limpiamente a la guía o portada
  if (!resolved) {
    const safeReturn = fromParam ?? "/";
    return NextResponse.redirect(new URL(safeReturn, SITE_URL), {
      status: 307,
      headers: REDIRECT_HEADERS,
    });
  }

  const clickId = crypto.randomUUID();
  const finalUrl = injectSubId(
    resolved.affiliateUrl,
    resolved.casino.subid_param,
    clickId
  );

  // Registro asíncrono de telemetría tras responder el 307 (no añade latencia al usuario)
  after(async () => {
    try {
      const telemetryDb = getTelemetryClient();
      const recordedSlot = resolved.usedFallback
        ? `${ctaSlot}_fallback_${requestedSlug}`.slice(0, 80)
        : ctaSlot;

      const { error: outboundError } = await telemetryDb
        .from("outbound_clicks")
        .insert({
          id: clickId,
          casino_slug: resolved.casino.slug,
          source_path: sourcePath,
          cta_slot: recordedSlot,
          country_code: countryCode,
          user_agent_type: userAgentType,
          referrer: refererHeader?.slice(0, 255) ?? null,
        });

      if (outboundError) {
        // Compatibilidad con el esquema actual mientras se aplica la migración de outbound_clicks
        await telemetryDb.from("affiliate_clicks").insert({
          casino_slug: resolved.casino.slug,
          referer_path: `${sourcePath} [slot:${recordedSlot}][cid:${clickId}]`.slice(0, 255),
          country_code: countryCode,
          user_agent: userAgent,
        });
      }
    } catch (err) {
      console.error("Error registrando telemetría de clic saliente:", err);
    }
  });

  return NextResponse.redirect(finalUrl, {
    status: 307,
    headers: REDIRECT_HEADERS,
  });
}
