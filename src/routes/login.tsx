import { useState, useEffect } from "react";
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { ShieldAlert, ArrowLeft, Loader2, Phone, User, Mail, Lock } from "lucide-react";
import { BarberGoLogo } from "../components/ui/logo";
import { InstallAppButton } from "../components/InstallAppButton";
import { toast } from "sonner";
import { getCurrentUser, setCurrentUser, addClient, logout, getBarberShopProfile, getClinicPngMirror, getLogoVersionToken } from "../lib/db";
import { supabase, isSupabaseConfigured } from "../lib/supabase";

import { updatePageMeta, DEFAULT_OG_IMAGE } from "../lib/meta";

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>) => {
    return {
      t: (search.t as string) || (search.barberia as string) || (search.clinica as string) || undefined,
      admin: search.admin ? String(search.admin) : undefined,
      role: search.role ? String(search.role) : undefined,
    };
  },
  loader: async (ctx) => {
    // LoaderFnContext não tem `search` — os params vêm em `location.search`.
    const loc = (ctx as any)?.location;
    const search = (loc?.search ?? {}) as Record<string, unknown>;
    const tenant = (search.t as string) || (search.barberia as string) || (search.clinica as string) || "";
    if (tenant) {
      const profile = await getBarberShopProfile(tenant);
      const pngIcon = profile?.logoUrl ? await getClinicPngMirror(profile) : null;
      return { profile, pngIcon };
    }
    return { profile: null, pngIcon: null };
  },
  head: ({ loaderData }) => {
    const profile = loaderData?.profile;
    const title = profile?.name ? `${profile.name} — Agendamento Online` : "Entrar - DoctorCorpo GO";
    const description = profile?.name
      ? `Agende sua consulta ou procedimento na clínica ${profile.name} online.`
      : "Acesse sua conta para agendar consultas ou gerenciar atendimentos na clínica.";
    const logoUrl = profile?.logoUrl?.trim() || DEFAULT_OG_IMAGE;
    // Espelho otimizado no próprio site (44KB) para a prévia carregar na hora —
    // só para logo externo: logo do Storage (upload novo) vai direto.
    const tenantPrefix = profile?.tenantId ? profile.tenantId.split("@")[0].toLowerCase().replace(/[^a-z0-9_-]/g, "") : "";
    const mirrorUrl = tenantPrefix && profile?.logoUrl && !profile.logoUrl.includes("/clinics/") && !profile.logoUrl.includes(".supabase.co/storage") ? `/clinics/${tenantPrefix}.webp` : null;
    // og:image precisa ser URL ABSOLUTA (WhatsApp/Facebook não resolvem caminho relativo)
    const finalImage = mirrorUrl ? `https://doctorcorpogo.netlify.app${mirrorUrl}` : logoUrl;
    // iOS usa apple-touch-icon (PNG obrigatório): espelho PNG verificado ou logo PNG/JPG cadastrado.
    const pngIcon = (loaderData as any)?.pngIcon as string | null | undefined;
    const appleTouchIcon =
      pngIcon ||
      (profile?.logoUrl && /\.(png|jpe?g)(\?.*)?$/i.test(profile.logoUrl.split("?")[0]) ? profile.logoUrl : null);
    const imageType = finalImage.toLowerCase().split("?")[0].endsWith(".webp") ? "image/webp" : finalImage.toLowerCase().split("?")[0].endsWith(".png") ? "image/png" : "image/jpeg";

    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:image", content: finalImage },
        { property: "og:image:secure_url", content: finalImage },
        { property: "og:image:type", content: imageType },
        { property: "og:image:width", content: mirrorUrl ? "512" : "1200" },
        { property: "og:image:height", content: mirrorUrl ? "512" : "630" },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
        { name: "twitter:image", content: finalImage },
        { name: "twitter:image:alt", content: title },
        { name: "robots", content: "index, follow" },
      ],
      links: [
        { rel: "canonical", href: "https://doctorcorpogo.netlify.app/login" },
        {
          rel: "manifest",
          href: profile
            ? `/manifest.webmanifest?t=${encodeURIComponent(profile.slug || profile.tenantId)}${getLogoVersionToken(profile.logoUrl) ? `&v=${encodeURIComponent(getLogoVersionToken(profile.logoUrl))}` : ""}`
            : "/manifest.json",
        },
        ...(profile?.logoUrl ? [
          { rel: "preload", as: "image", href: mirrorUrl || logoUrl, fetchPriority: "high" },
          { rel: "icon", href: logoUrl }
        ] : []),
        ...(appleTouchIcon ? [{ rel: "apple-touch-icon", href: appleTouchIcon }] : [])
      ]
    };
  },
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  // Fluxo do cliente (link da clínica / app instalado): nasce JÁ como cliente —
  // o formulário de admin nunca aparece para o cliente, nem por um instante (SSR incluso).
  const routeSearch = Route.useSearch() as { t?: string; admin?: string; role?: string };
  const isAdminOverrideRoute = routeSearch.admin === "true" || routeSearch.role === "admin";
  // Perfil vindo do loader (SSR): foto e nome da clínica desde o primeiro paint — sem flash do logo padrão.
  const loaderData = Route.useLoaderData() as { profile: any } | undefined;
  const [activeTab, setActiveTab] = useState<"client" | "admin">(routeSearch.t && !isAdminOverrideRoute ? "client" : "admin");
  const [loading, setLoading] = useState(false);
  const [isClientOnly, setIsClientOnly] = useState(!!routeSearch.t && !isAdminOverrideRoute);
  const [shopProfile, setShopProfile] = useState<any>(loaderData?.profile || null);
  const [isAdminOverride, setIsAdminOverride] = useState(false);

  // Client form state
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");

  // Admin form state
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");

  // Check if already logged in
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const isOverride = params.get("admin") === "true" || params.get("role") === "admin";
      setIsAdminOverride(isOverride);
      
      if (isOverride) {
        setIsClientOnly(false);
        setActiveTab("admin");
        window.localStorage.removeItem("mbg_client_tenant");
      } else {
        const tenant = params.get("t") || params.get("clinica") || params.get("barberia");
        if (tenant) {
          window.localStorage.setItem("mbg_client_tenant", tenant);
          setIsClientOnly(true);
          setActiveTab("client");
          getBarberShopProfile(tenant).then((prof) => {
            setShopProfile(prof);
            updatePageMeta(prof);
          });
        } else {
          setIsClientOnly(false);
          setActiveTab("admin");
          const storedTenant = window.localStorage.getItem("mbg_client_tenant");
          if (storedTenant) {
            // App instalado/fluxo de cliente: mantém SOMENTE o login de cliente.
            // (O dono da clínica acessa o admin via /login?admin=true)
            setIsClientOnly(true);
            setActiveTab("client");
            getBarberShopProfile(storedTenant).then((prof) => {
              setShopProfile(prof);
              updatePageMeta(prof);
            });
          }
        }
      }
    }

    const checkSession = async () => {
      const urlParams = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : new URLSearchParams();
      if (isSupabaseConfigured) {
        const { data: { session } } = await supabase.auth.getSession();
        
        const isClientLink = urlParams.get("t") || urlParams.get("clinica") || urlParams.get("barberia");

        if (session && !isClientLink) {
          setCurrentUser({
            role: "admin",
            name: session.user?.user_metadata?.name || "Profissional Administrador",
            email: session.user?.email || "",
          });
          navigate({ to: "/admin" });
        } else {
          // Prevent infinite redirect loops if there is an offline session but no Supabase session
          const localSession = getCurrentUser();
          if (localSession && localSession.role === "admin") {
            logout();
          } else if (localSession && localSession.role === "client") {
            const isOverride = urlParams.get("admin") === "true" || urlParams.get("role") === "admin";
            if (!isOverride) {
              navigate({ to: "/client" });
            }
          }
        }
      } else {
        const session = getCurrentUser();
        if (session) {
          if (session.role === "admin") {
            navigate({ to: "/admin" });
          } else {
            const isOverride = urlParams.get("admin") === "true" || urlParams.get("role") === "admin";
            if (!isOverride) {
              navigate({ to: "/client" });
            }
          }
        }
      }
    };

    checkSession();
  }, [navigate]);

  const handleClientSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim() || clientPhone.length < 10) {
      toast.error("Por favor, preencha o nome e um telefone válido.");
      return;
    }

    setLoading(true);
    setTimeout(async () => {
      // Add or find client in database
      const client = await addClient(clientName, clientPhone);
      
      // Save session
      setCurrentUser({
        role: "client",
        name: client.name,
        phone: client.phone,
      });

      toast.success(`Bem-vindo, ${client.name}! Redirecionando para o agendamento...`);
      navigate({ to: "/client" });
      setLoading(false);
    }, 800);
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminEmail || !adminPassword) {
      toast.error("Por favor, preencha todos os campos.");
      return;
    }

    setLoading(true);
    if (isSupabaseConfigured) {
      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: adminEmail,
          password: adminPassword,
        });

        if (error) throw error;

        // Save session locally to support getCurrentUser()
        setCurrentUser({
          role: "admin",
          name: data.user?.user_metadata?.name || "Profissional Administrador",
          email: adminEmail,
        });

        toast.success("Login administrativo efetuado com sucesso!");
        navigate({ to: "/admin" });
      } catch (error: any) {
        console.error("Erro no login ADM:", error);
        toast.error(error.message || "E-mail ou senha incorretos.");
      } finally {
        setLoading(false);
      }
    } else {
      // Fallback local if Supabase is not configured: check if there's a custom password saved
      const storedPassword = typeof window !== "undefined" ? window.localStorage.getItem(`mbg_local_password_${adminEmail}`) : null;
      const expectedPassword = storedPassword || "123456";
      
      if (adminPassword === expectedPassword) {
        setCurrentUser({
          role: "admin",
          name: adminEmail.split("@")[0].toUpperCase(),
          email: adminEmail,
        });
        toast.success("Login efetuado com sucesso!");
        navigate({ to: "/admin" });
      } else {
        toast.error("Senha incorreta.");
      }
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-white flex flex-col justify-between antialiased">
      {/* Header / Nav */}
      <header className="px-6 py-4 flex items-center justify-end min-h-[52px]">
        {shopProfile && activeTab !== "admin" && <InstallAppButton clinicName={shopProfile.name} />}
      </header>

      {/* Main card */}
      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md glass-card rounded-3xl p-8 shadow-2xl transition-all duration-500 glow-emerald">
          {/* Logo */}
          <div className="flex flex-col items-center mb-8">
            {shopProfile?.logoUrl ? (
              <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-amber-500 mb-3 flex items-center justify-center bg-zinc-900 shadow-xl shrink-0">
                <img
                  src={(shopProfile.logoUrl || "").includes(".supabase.co/storage")
                    ? shopProfile.logoUrl
                    : `/clinics/${String(shopProfile.tenantId || "").split("@")[0].toLowerCase().replace(/[^a-z0-9_-]/g, "")}.webp`}
                  alt={shopProfile.name}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    if ((e.currentTarget as HTMLImageElement).src !== shopProfile.logoUrl) {
                      (e.currentTarget as HTMLImageElement).src = shopProfile.logoUrl;
                    }
                  }}
                />
              </div>
            ) : (
              <BarberGoLogo className="w-16 h-16 mb-3 animate-pulse" />
            )}
            <h1 className="text-2xl font-extrabold tracking-tight">
              {shopProfile ? shopProfile.name : (
                <>DoctorCorpo <span className="text-amber-500">GO</span></>
              )}
            </h1>
            <p className="text-zinc-500 text-xs mt-1 text-center">
              {activeTab === "admin" ? "Acesse sua conta para gerenciar a clínica" : "Identifique-se para agendar sua consulta"}
            </p>
          </div>

          {/* Role selection tab */}
          {activeTab === "admin" ? (
            <div className="flex justify-center mb-6">
              <span className="rounded-xl bg-amber-500 text-zinc-950 px-8 py-2.5 text-xs font-black uppercase shadow-md glow-emerald-sm tracking-wider select-none">
                PROFISSIONAL / ADM
              </span>
            </div>
          ) : (
            <div className="flex justify-center mb-6">
              <span className="rounded-xl bg-amber-500 text-zinc-950 px-8 py-2.5 text-xs font-black uppercase shadow-md glow-emerald-sm tracking-wider select-none">
                CLIENTE
              </span>
            </div>
          )}

          {activeTab === "client" || isClientOnly ? (
            /* CLIENT FORM */
            <form onSubmit={handleClientSubmit} className="space-y-4">
              <div>
                <label className="text-[10px] font-extrabold uppercase tracking-wider text-amber-400">Seu Nome</label>
                <div className="relative mt-1.5">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                  <input
                    type="text"
                    required
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Ex: João da Silva"
                    className="w-full rounded-xl bg-zinc-950/90 pl-11 pr-4 py-3.5 text-sm text-amber-300 placeholder:text-zinc-600 ring-2 ring-amber-500/50 shadow-[0_0_10px_rgba(20,184,166,0.25)] focus:ring-amber-400 focus:outline-none transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-extrabold uppercase tracking-wider text-amber-400">Celular (WhatsApp)</label>
                <div className="relative mt-1.5">
                  <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                  <input
                    type="tel"
                    required
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value.replace(/\D/g, ""))}
                    placeholder="Ex: 62999998888"
                    className="w-full rounded-xl bg-zinc-950/90 pl-11 pr-4 py-3.5 text-sm text-amber-300 placeholder:text-zinc-650 ring-2 ring-amber-500/50 shadow-[0_0_10px_rgba(20,184,166,0.25)] focus:ring-amber-400 focus:outline-none transition-all"
                  />
                </div>
                <p className="text-[10px] text-zinc-400 mt-1 font-semibold">Apenas números com DDD</p>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-amber-500 py-3.5 text-sm font-black tracking-wide text-zinc-950 hover:bg-amber-400 active:scale-95 transition-all shadow-lg shadow-amber-500/10 flex items-center justify-center gap-2 mt-2 cursor-pointer"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin text-zinc-950" /> : "AGENDAR MEU HORÁRIO →"}
              </button>
            </form>
          ) : (
            /* ADMIN FORM */
            <form onSubmit={handleAdminSubmit} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-amber-400">E-mail Administrativo</label>
                <div className="relative mt-1.5">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                  <input
                    type="email"
                    required
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    placeholder="admin@doctorcorpo.com"
                    className="w-full rounded-xl bg-zinc-950/90 pl-11 pr-4 py-3.5 text-sm text-amber-300 placeholder:text-zinc-600 ring-2 ring-amber-500/50 shadow-[0_0_10px_rgba(20,184,166,0.25)] focus:ring-amber-400 focus:outline-none transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-extrabold uppercase tracking-wider text-amber-400">Senha</label>
                <div className="relative mt-1.5">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                  <input
                    type="password"
                    required
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="••••••"
                    className="w-full rounded-xl bg-zinc-950/90 pl-11 pr-4 py-3.5 text-sm text-amber-300 placeholder:text-zinc-650 ring-2 ring-amber-500/50 shadow-[0_0_10px_rgba(20,184,166,0.25)] focus:ring-amber-400 focus:outline-none transition-all"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-amber-500 py-3.5 text-sm font-black tracking-wide text-zinc-950 hover:bg-amber-400 active:scale-95 transition-all shadow-lg shadow-amber-500/10 flex items-center justify-center gap-2 mt-2 cursor-pointer"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin text-zinc-950" /> : "ENTRAR NO PAINEL →"}
              </button>
            </form>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="py-6 text-center text-xs text-zinc-600 border-t border-zinc-900/60">
        © {new Date().getFullYear()} DoctorCorpo GO — Todos os direitos reservados.
      </footer>
    </div>
  );
}
