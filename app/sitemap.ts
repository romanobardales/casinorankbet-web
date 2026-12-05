import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";

// Regenera el sitemap cada hora (si prefieres tiempo real en cada petición, usa: export const dynamic = "force-dynamic";)
export const revalidate = 3600;

const BASE_URL = "https://www.casinorankbet.com";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  // Ajusta el nombre de la tabla y columnas según tu esquema real en Supabase
  const { data: guias, error } = await supabase
    .from("guias_seo") // <-- Reemplaza por el nombre de tu tabla
    .select("pais, metodo_pago, juego, bono, updated_at, created_at");

  if (error || !guias) {
    return [
      {
        url: BASE_URL,
        lastModified: new Date(),
        changeFrequency: "daily",
        priority: 1,
      },
    ];
  }

  const guideEntries: MetadataRoute.Sitemap = guias.map((g) => {
    // Si guardas la ruta en una sola columna (ej. g.slug = "chile/webpay/aviator/bienvenida"),
    // cambia esta línea por: const path = g.slug.replace(/^\/+/, "");
    const path = `${g.pais}/${g.metodo_pago}/${g.juego}/${g.bono}`;
    const lastMod = g.updated_at || g.created_at;

    return {
      url: `${BASE_URL}/${path}`,
      lastModified: lastMod ? new Date(lastMod) : new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    };
  });

  // Usa la fecha de la guía más reciente como lastModified de la portada
  const latestUpdate = guideEntries.reduce<Date>((latest, entry) => {
    const date = entry.lastModified ? new Date(entry.lastModified) : latest;
    return date > latest ? date : latest;
  }, new Date(0));

  return [
    {
      url: BASE_URL,
      lastModified: latestUpdate.getTime() > 0 ? latestUpdate : new Date(),
      changeFrequency: "daily",
      priority: 1,
    },
    ...guideEntries,
  ];
}