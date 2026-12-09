-- PRD v2.0 — Evolución del esquema de afiliación y telemetría (CasinoRankBet)
-- Compatible con datos existentes en `casinos`, `countries`, `payment_methods` y `bonus_types`.

-- 1. Ampliar tabla `casinos` con licencias, estado de afiliación, SubID y métricas de score
ALTER TABLE public.casinos
  ADD COLUMN IF NOT EXISTS logo_url text,
  ADD COLUMN IF NOT EXISTS license_authority text,
  ADD COLUMN IF NOT EXISTS license_number text,
  ADD COLUMN IF NOT EXISTS affiliate_status text NOT NULL DEFAULT 'active'
    CHECK (affiliate_status IN ('pending', 'active', 'paused')),
  ADD COLUMN IF NOT EXISTS base_affiliate_url text,
  ADD COLUMN IF NOT EXISTS subid_param text,
  ADD COLUMN IF NOT EXISTS rating_withdrawal numeric(3, 1),
  ADD COLUMN IF NOT EXISTS rating_payments numeric(3, 1),
  ADD COLUMN IF NOT EXISTS rating_bonuses numeric(3, 1),
  ADD COLUMN IF NOT EXISTS rating_games numeric(3, 1),
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- Sincronizar URLs existentes hacia base_affiliate_url si está vacío
UPDATE public.casinos
SET base_affiliate_url = affiliate_url
WHERE base_affiliate_url IS NULL AND affiliate_url IS NOT NULL;

-- 2. Tabla de telemetría de atribución por clic (P0-4)
CREATE TABLE IF NOT EXISTS public.outbound_clicks (
  id uuid PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  casino_slug text NOT NULL,
  source_path text NOT NULL,
  cta_slot text NOT NULL DEFAULT 'unknown',
  country_code text NOT NULL DEFAULT 'UNKNOWN',
  user_agent_type text NOT NULL DEFAULT 'desktop'
    CHECK (user_agent_type IN ('mobile', 'desktop')),
  referrer text
);

CREATE INDEX IF NOT EXISTS idx_outbound_clicks_created_at
  ON public.outbound_clicks (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_outbound_clicks_casino_slug
  ON public.outbound_clicks (casino_slug);
CREATE INDEX IF NOT EXISTS idx_outbound_clicks_source_path
  ON public.outbound_clicks (source_path);

ALTER TABLE public.outbound_clicks ENABLE ROW LEVEL SECURITY;

-- Permitir inserción desde servidor (service_role bypassa RLS automáticamente;
-- esta política permite escritura segura si aún se usa publishable key).
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'outbound_clicks'
      AND policyname = 'allow_insert_outbound_clicks'
  ) THEN
    CREATE POLICY allow_insert_outbound_clicks
      ON public.outbound_clicks
      FOR INSERT
      TO anon, authenticated
      WITH CHECK (true);
  END IF;
END $$;

-- 3. Matriz real Depósito -> Retiro en moneda local CLP (P1-1)
CREATE TABLE IF NOT EXISTS public.casino_payment_methods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  casino_id uuid NOT NULL REFERENCES public.casinos(id) ON DELETE CASCADE,
  payment_method_id uuid NOT NULL REFERENCES public.payment_methods(id) ON DELETE CASCADE,
  country_id uuid NOT NULL REFERENCES public.countries(id) ON DELETE CASCADE,
  supports_deposit boolean NOT NULL DEFAULT true,
  supports_withdrawal boolean NOT NULL DEFAULT false,
  min_deposit_local integer,
  min_withdrawal_local integer,
  withdrawal_eta_hours integer,
  notes text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (casino_id, payment_method_id, country_id)
);

ALTER TABLE public.casino_payment_methods ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'casino_payment_methods'
      AND policyname = 'public_read_casino_payment_methods'
  ) THEN
    CREATE POLICY public_read_casino_payment_methods
      ON public.casino_payment_methods
      FOR SELECT
      TO anon, authenticated
      USING (true);
  END IF;
END $$;

-- 4. Ofertas y contribución de rollover por juego en CLP (P1-2)
CREATE TABLE IF NOT EXISTS public.casino_offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  casino_id uuid NOT NULL REFERENCES public.casinos(id) ON DELETE CASCADE,
  country_id uuid NOT NULL REFERENCES public.countries(id) ON DELETE CASCADE,
  bonus_type_id uuid NOT NULL REFERENCES public.bonus_types(id) ON DELETE CASCADE,
  headline text NOT NULL,
  match_pct integer,
  max_bonus_local integer,
  min_deposit_local integer,
  wagering_multiplier numeric(5, 1),
  valid_days integer,
  game_contribution_json jsonb NOT NULL DEFAULT '{"tragamonedas": 100, "aviator": 10, "ruleta-en-vivo": 10, "plinko": 0}'::jsonb,
  verified_at timestamptz NOT NULL DEFAULT now(),
  is_active boolean NOT NULL DEFAULT true,
  UNIQUE (casino_id, country_id, bonus_type_id)
);

ALTER TABLE public.casino_offers ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'casino_offers'
      AND policyname = 'public_read_casino_offers'
  ) THEN
    CREATE POLICY public_read_casino_offers
      ON public.casino_offers
      FOR SELECT
      TO anon, authenticated
      USING (is_active = true);
  END IF;
END $$;
