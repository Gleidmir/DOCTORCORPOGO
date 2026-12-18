import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { Toaster } from "sonner";
import { initDB } from "../lib/db";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" },
      { title: "DOCTORCORPO GO" },
      { name: "description", content: "DoctorCorpo GO — Seu horário, seu procedimento, você no controle. Sistema de agendamento online fácil e prático para clínicas de estética e odontologia." },
      { name: "author", content: "DoctorCorpo GO" },
      { property: "og:title", content: "DOCTORCORPO GO" },
      { property: "og:description", content: "DoctorCorpo GO — Seu horário, seu procedimento, você no controle. Sistema de agendamento online fácil e prático para clínicas de estética e odontologia." },
      { property: "og:image", content: "https://doctorcorpogo.netlify.app/og_image.png?v=6" },
      { property: "og:image:secure_url", content: "https://doctorcorpogo.netlify.app/og_image.png?v=6" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@doctorcorpogo" },
      { name: "twitter:title", content: "DOCTORCORPO GO" },
      { name: "twitter:description", content: "DoctorCorpo GO — Seu horário, seu procedimento, você no controle. Sistema de agendamento online fácil e prático para clínicas de estética e odontologia." },
      { name: "twitter:image", content: "https://doctorcorpogo.netlify.app/og_image.png?v=6" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      { name: "apple-mobile-web-app-title", content: "DoctorCorpo GO" },
      { name: "theme-color", content: "#09090b" },
      { name: "keywords", content: "dentista, clinica de estetica, harmonização facial, preenchimento labial, botox, odontologia, clareamento dental, doctorcorpogo, doctorcorpo, agendamento de consulta, estetica goiás" },
      { name: "robots", content: "index, follow" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      // Manifest é injetado pelas rotas /client e /login com a identidade da clínica
      // (nome + foto como ícone). A landing/admin não são instaláveis.
      {
        rel: "icon",
        type: "image/png",
        href: "/og_image.png?v=6",
      },
      // Sem apple-touch-icon aqui: o iOS usaria o primeiro link (logo do app).
      // O ícone correto (foto da clínica, em PNG) é injetado pelas rotas /client e /login.
      {
        rel: "canonical",
        href: "https://doctorcorpogo.netlify.app",
      },
    ],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Dentist",
            "name": "DoctorCorpo GO",
            "image": "https://doctorcorpogo.netlify.app/og_image.png?v=6",
            "url": "https://doctorcorpogo.netlify.app",
            "telephone": "+5562993299120",
            "priceRange": "$$$",
            "address": {
              "@type": "PostalAddress",
              "addressLocality": "Goiânia",
              "addressRegion": "GO",
              "addressCountry": "BR"
            },
            "openingHoursSpecification": {
              "@type": "OpeningHoursSpecification",
              "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
              "opens": "08:00",
              "closes": "19:00"
            }
          })
        }
      ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const tenant = params.get("t") || params.get("clinica") || params.get("barberia");
      if (tenant) {
        window.localStorage.setItem("mbg_client_tenant", tenant);
      }
      // PWA: registra o Service Worker SOMENTE na área do cliente (/client).
      // Admin e login nunca são cacheados.
      if (
        import.meta.env.PROD &&
        "serviceWorker" in navigator &&
        window.location.pathname.startsWith("/client")
      ) {
        navigator.serviceWorker.register("/sw.js").catch(() => {});
      }
    }
    initDB();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
      <Toaster richColors position="top-right" />
    </QueryClientProvider>
  );
}
