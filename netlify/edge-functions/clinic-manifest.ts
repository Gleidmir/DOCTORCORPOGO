import type { Context } from "@netlify/edge-functions";

const SUPABASE_URL = "https://jivbwqghmiwxgrljkmrp.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_D-2zZjJok7kV7V4-cvu9Wg_azYUv1tc";
const DEFAULT_ICON = "/og_image.png?v=6";

export const config = {
  path: "/manifest.webmanifest",
};

function imageTypeFor(url: string): string {
  const clean = url.split("?")[0].toLowerCase();
  if (clean.endsWith(".webp")) return "image/webp";
  if (clean.endsWith(".jpg") || clean.endsWith(".jpeg")) return "image/jpeg";
  if (clean.endsWith(".svg")) return "image/svg+xml";
  return "image/png";
}

function tenantPrefixOf(tenantId: string): string {
  return tenantId.split("@")[0].toLowerCase().replace(/[^a-z0-9_-]/g, "");
}

export default async (request: Request, context: Context) => {
  const url = new URL(request.url);
  const tenantParam = (url.searchParams.get("t") || "").trim();

  let shopName = "";
  let shopLogo = "";
  let canonicalTenant = tenantParam;

  if (tenantParam) {
    try {
      const encodedTenant = encodeURIComponent(tenantParam);
      const endpoint = `${SUPABASE_URL}/rest/v1/barber_shops?select=name,logo_url,tenant_id&or=(tenant_id.eq.${encodedTenant},tenant_id.like.${encodedTenant}@*)&limit=1`;
      const res = await fetch(endpoint, {
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        },
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          shopName = data[0].name || "";
          shopLogo = (data[0].logo_url || "").trim();
          canonicalTenant = data[0].tenant_id || tenantParam;
        }
      }
    } catch (e) {
      console.error("clinic-manifest fetch error:", e);
    }
  }

  // Prefere a versão otimizada espelhada no site (~44KB) quando ela existir —
  // é a foto que vira ícone/splash do app instalado, sem baixar arquivo pesado.
  let iconUrl = shopLogo ? new URL(shopLogo, url.origin).toString() : DEFAULT_ICON;
  let iconType = shopLogo ? imageTypeFor(shopLogo) : "image/png";
  const prefix = tenantPrefixOf(canonicalTenant);
  if (prefix && shopLogo && !shopLogo.includes("/clinics/")) {
    try {
      const mirror = `${url.origin}/clinics/${prefix}.webp`;
      const head = await fetch(mirror, { method: "HEAD" });
      if (head.ok) {
        iconUrl = mirror;
        iconType = "image/webp";
      }
    } catch (e) {}
  }

  // Genérico para qualquer clínica com logo externo: ícone redimensionado via
  // Netlify Image CDN (512px WebP) — só usa se o CDN responder imagem de verdade.
  const isExternalLogo =
    /^https?:\/\//i.test(shopLogo) && !shopLogo.includes("/clinics/") && !shopLogo.includes(".supabase.co");
  if (isExternalLogo && iconUrl === new URL(shopLogo, url.origin).toString()) {
    try {
      const cdnUrl = `${url.origin}/.netlify/images?url=${encodeURIComponent(shopLogo)}&w=512&output=webp&q=75`;
      const cdnRes = await fetch(cdnUrl);
      if (cdnRes.ok && (cdnRes.headers.get("content-type") || "").includes("image/")) {
        iconUrl = cdnUrl;
        iconType = "image/webp";
      }
    } catch (e) {}
  }

  const displayName = shopName || "DoctorCorpo GO";
  const startUrl = tenantParam ? `/client?t=${encodeURIComponent(tenantParam)}` : "/client";
  const manifest = {
    name: displayName,
    short_name: displayName.slice(0, 24),
    description: shopName
      ? `Agende seu horário na clínica ${shopName} online de forma rápida e prática!`
      : "Agendamento online prático para procedimentos odontológicos e estéticos.",
    start_url: startUrl,
    display: "standalone",
    background_color: "#09090b",
    theme_color: "#0f766e",
    orientation: "portrait",
    scope: "/client",
    icons: [
      { src: iconUrl, sizes: "192x192", type: iconType, purpose: "any maskable" },
      { src: iconUrl, sizes: "512x512", type: iconType, purpose: "any maskable" },
    ],
    categories: ["medical", "health", "lifestyle"],
    shortcuts: [
      {
        name: "Agendar Horário",
        short_name: "Agendar",
        description: "Fazer um novo agendamento",
        url: startUrl,
        icons: [{ src: iconUrl, sizes: "192x192", type: iconType }],
      },
      {
        name: "Meus Agendamentos",
        short_name: "Agendamentos",
        description: "Ver meus agendamentos",
        url: startUrl,
        icons: [{ src: iconUrl, sizes: "192x192", type: iconType }],
      },
    ],
  };

  return new Response(JSON.stringify(manifest, null, 2), {
    status: 200,
    headers: {
      "content-type": "application/manifest+json; charset=utf-8",
      "cache-control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
};
