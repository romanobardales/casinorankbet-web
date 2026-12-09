# PRD — CasinoRankBet.com (v2.0)

> **Documento maestro de producto y arquitectura.**  
> Úsalo como fuente de verdad para cualquier desarrollo, refactorización o tarea ejecutada por agentes en este repositorio.

---

## 1. Visión y estado actual

**CasinoRankBet.com** es una plataforma programática de comparación cuantitativa de casinos online para Latinoamérica (**Fase 1: Chile**), enfocada en resolver la decisión real de depósito, juego y retiro del usuario mediante datos estructurados en moneda local (CLP), herramientas de cálculo de bonos y transparencia regulatoria.

* **Dominio canónico único:** `https://www.casinorankbet.com`
* **Mercado objetivo (Fase 1):** Chile (`cl`, idioma `es-CL`, moneda `CLP`).
* **Modelo de negocio:** Adquisición orgánica SEO (*long-tail* transaccional) monetizada vía afiliación iGaming (CPA / RevShare / Híbrido) con atribución a nivel de clic y URL.
* **Stack técnico:** Next.js 16 (App Router con `cacheComponents: true`), TypeScript, Tailwind CSS, Supabase (PostgreSQL), Vercel.
* **Base en producción:**
  * 37 URLs activas: portada (`/`) + 36 guías en `/chile/[pago]/[juego]/[bono]` (`webpay`, `cuenta-rut`, `usdt` × `aviator`, `plinko`, `ruleta-en-vivo`, `tragamonedas` × `bienvenida`, `tiradas-gratis`, `sin-deposito`).
  * Dominio unificado con `www`, `sitemap.xml` activo en Google Search Console, `metadataBase` en `app/layout.tsx` y canónica configurada en `app/page.tsx`.
  * Solicitudes de afiliación en curso: Betsson Group, Kaizen (Betano) y Coolbet.

---

## 2. Reglas inquebrantables de arquitectura y compliance

Cualquier cambio en el repositorio **DEBE** cumplir estrictamente estas reglas:

1. **Canonicalización estricta (`www`):** Toda URL absoluta generada (`sitemap.ts`, `robots.ts`, `<link rel="canonical">`, Open Graph, JSON-LD) debe usar `https://www.casinorankbet.com`. Prohibido emitir URLs sin `www`.
2. **Compatibilidad con Next.js 16 (`cacheComponents: true`):**
   * **PROHIBIDO** usar `export const revalidate` o `export const dynamic` en rutas o páginas (rompe el build en Turbopack).
   * Toda caché de lecturas a Supabase debe encapsularse en funciones con `"use cache"`, `cacheLife(...)` y `cacheTag(...)`.
3. **Acceso a datos (Supabase):**
   * Reutilizar exclusivamente el cliente existente en `@/lib/supabase` para lecturas públicas.
   * Usar `service_role` únicamente en Route Handlers de servidor (`/out/[slug]`, webhooks de revalidación) para escritura de telemetría.
4. **Mobile-first:** El rastreo principal es *smartphone crawler*. Las tablas comparativas, calculadoras y CTAs deben renderizar limpias y sin *overflow* horizontal en viewports de `360px–390px`.
5. **Compliance Chile (SCJ / YMYL):**
   * Prohibido usar logotipos de la SCJ o afirmar que un operador cuenta con licencia local chilena mientras la ley siga en trámite.
   * Mostrar siempre la jurisdicción y número/entidad de licencia extranjera verificable del operador (ej. MGA, Curaçao, Kahnawake).
   * Todo enlace de afiliado debe pasar por `/out/[slug]` y llevar `rel="nofollow sponsored noopener noreferrer"`.
   * Sello **+18**, aviso de juego responsable y términos clave del bono visibles junto a cada oferta.
6. **Control Anti-*Thin Content*:** Si una combinación `/[pais]/[pago]/[juego]/[bono]` no tiene al menos 2 ofertas compatibles verificadas en Supabase (o es semánticamente vacía, como `sin-deposito` sin inventario real), debe mostrar aviso honesto de alternativa o devolver `robots: { index: false, follow: true }`.

---

## 3. Evolución del modelo de datos en Supabase

Sobre el esquema relacional existente (`countries`, `payment_methods`, `game_types`, bonos y guías), normalizar/añadir las siguientes entidades:

| Tabla | Campos clave | Propósito |
| :--- | :--- | :--- |
| **`casinos`** | `id`, `slug`, `name`, `logo_url`, `license_authority`, `license_number`, `affiliate_status` (`pending`\|`active`\|`paused`), `base_affiliate_url`, `subid_param`, `rating_withdrawal`, `rating_payments`, `rating_bonuses`, `rating_games`, `updated_at` | Fuente única de verdad de operadores, licencias y métricas para el *CasinoRank Score*. |
| **`casino_payment_methods`** | `casino_id`, `payment_method_id`, `country_id`, `supports_deposit` (bool), `supports_withdrawal` (bool), `min_deposit_local`, `min_withdrawal_local`, `withdrawal_eta_hours`, `notes` | Alimenta la matriz real **Depósito → Retiro** en CLP (ej. Webpay solo depósito → retiro vía transferencia/CuentaRUT). |
| **`casino_offers`** | `id`, `casino_id`, `country_id`, `bonus_type_id`, `headline`, `match_pct`, `max_bonus_local`, `min_deposit_local`, `wagering_multiplier`, `valid_days`, `game_contribution_json` (`{"tragamonedas": 100, "aviator": 10, "ruleta-en-vivo": 10, "plinko": 0}`), `verified_at`, `is_active` | Alimenta las tarjetas comparativas y la **Calculadora de Rollover** con precisión matemática. |
| **`outbound_clicks`** | `id` (uuid = `click_id`), `created_at`, `casino_slug`, `source_path`, `cta_slot` (`hero`\|`table_row_1`\|`calculator`), `country_code`, `user_agent_type` (`mobile`\|`desktop`), `referrer` | Telemetría de atribución propia para medir CTR por página y cruzar con reportes de FTD del operador. |

---

## 4. Backlog priorizado y criterios de aceptación

### Fase P0 — Cimentación SEO, Enlazado, Compliance y Motor de Afiliados (Sprint inmediato)

* **[P0-1] Canónicas y `hreflang` dinámicos:**
  * Actualizar `generateMetadata` en `app/[pais]/[pago]/[juego]/[bono]/page.tsx` con `alternates: { canonical: "/...", languages: { "es-CL": "/..." } }` y metadatos únicos sin `undefined`.
  * *Criterio de aceptación:* Inspección de URL en Search Console muestra canónica declarada con `www` en las 36 guías.
* **[P0-2] Grafo de enlazado interno HTML:**
  * Exponer enlaces `<Link>` rastreables en la portada hacia las guías principales.
  * Añadir componente `<RelatedGuides />` al pie de cada guía enlazando 3 guías del mismo pago y 3 del mismo juego.
  * *Criterio de aceptación:* Cero páginas huérfanas; las 36 guías son alcanzables en ≤ 2 clics desde `/` usando HTML puro.
* **[P0-3] Rastreo (`app/robots.ts`):**
  * Permitir `/`, bloquear `/out/` y `/api/`, y declarar `sitemap: "https://www.casinorankbet.com/sitemap.xml"`.
  * *Criterio de aceptación:* `GET /robots.txt` devuelve 200 con directivas exactas.
* **[P0-4] Motor `/out/[slug]` con SubID:**
  * Crear `app/out/[slug]/route.ts`. Recibe `?from=<path>&slot=<cta_slot>`, genera `click_id` (UUID), inserta evento asíncrono en `outbound_clicks`, inyecta `click_id` en `subid_param` de `base_affiliate_url` y responde `307 Temporary Redirect` con cabecera `X-Robots-Tag: noindex, nofollow`.
  * *Criterio de aceptación:* Cambiar una URL de afiliado en Supabase actualiza todo el sitio sin redeploy; si el casino está `paused` o sin link, redirige a fallback controlado sin 404/500.
* **[P0-5] Compliance y páginas legales:**
  * Crear `/metodologia`, `/juego-responsable`, `/politica-privacidad` y `/terminos`.
  * Añadir en el footer: sello **+18**, correo `contacto@casinorankbet.com` y descargo editorial sobre licencias extranjeras y regulación en trámite en Chile.
  * *Criterio de aceptación:* Cumple checklist de revisión de *Affiliate Managers* (Betsson, Betano, Coolbet).
* **[P0-6] Revisión semántica de `sin-deposito`:**
  * Adaptar el copy de las rutas `*/sin-deposito` para explicar el retiro con ese método de pago y aplicar `noindex` automático si una combinación tiene 0 ofertas activas en Supabase.
  * *Criterio de aceptación:* Ninguna URL indexada promete un bono inexistente o muestra tablas vacías.

### Fase P1 — Diferenciación, CRO, Arquitectura Hub y Datos Estructurados

* **[P1-1] Bloque "Ruta Depósito → Retiro":** Mostrar por operador si el método permite retiros, alternativa de cobro (ej. Webpay → CuentaRUT), mínimo en CLP y plazo real.
* **[P1-2] Calculadora de Rollover por Juego (CLP):** Widget interactivo en React que calcula bono, monto total a apostar y apuesta real ajustada por el `%` de contribución del juego actual (`game_contribution_json`).
* **[P1-3] Índice *CasinoRank Score*:** Nota transparente (0–10) ponderada por velocidad de retiro (30 %), pagos locales (25 %), condiciones de bono (25 %) y oferta del juego (20 %), enlazada a `/metodologia`.
* **[P1-4] Páginas Hub intermedias:** Implementar `/chile`, `/chile/[pago]` y `/chile/[juego]` con tabla agregadora y enlaces a rutas hijas; incorporarlas a `app/sitemap.ts`.
* **[P1-5] Sitemap con `lastmod` real + `cacheTag`:** Usar `updated_at` real de Supabase en `app/sitemap.ts` y envolver lecturas en `"use cache"` + `cacheLife("hours")` + `cacheTag`.
* **[P1-6] Datos estructurados (JSON-LD):** Inyectar `BreadcrumbList` en todas las rutas y `FAQPage` con preguntas reales del mercado chileno.

### Fase P2 — Profundización en Chile y Escalado LatAm

* **[P2-1] Expansión de pagos locales Chile:** Incorporar **MACH** y **Khipu** a `payment_methods` (+24 guías).
* **[P2-2] Reseñas individuales:** Crear `/casinos/[slug]` (Betano, Betsson, Coolbet, etc.) con ficha de licencia, tiempos de retiro y pros/contras.
* **[P2-3] Panel de rendimiento interno:** Vista protegida (`/admin/metrics`) o vista SQL agregando clics de `outbound_clicks` por `source_path`, `casino_slug` y `cta_slot`.
* **[P2-4] Expansión segundo mercado:** Replicar arquitectura para México (`mx`) o Perú (`pe`) aprovechando `hreflang` y el esquema multi-país.

---

## 5. KPIs y métricas de éxito (90 días)

* **Indexación:** ≥ 85 % de las URLs válidas del sitemap indexadas en Google Search Console sin errores de canónica.
* **Core Web Vitals (móvil):** LCP < 2.5 s, CLS < 0.1, INP < 200 ms.
* **Monetización:** CTR de salida (`/out/` / visitas orgánicas) ≥ 12 %; 100 % de los clics registrados con `click_id`.
* **Comercial:** ≥ 3 programas de afiliación activos en Chile con enlaces dinámicos gestionados desde Supabase.

---

## 6. Definition of Done (para cualquier PR o tarea)

1. `npm run build` pasa en verde en Turbopack sin errores de `cacheComponents`.
2. Ninguna URL del sitio contiene `https://casinorankbet.com` sin `www`.
3. Todas las páginas nuevas incluyen `canonical`, `title` y `description` únicos y se ven limpias en móvil (`375px`).
4. Ningún enlace de afiliado expone el tracking URL crudo directamente en el DOM sin `rel="nofollow sponsored"`.