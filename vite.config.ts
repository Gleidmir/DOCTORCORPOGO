// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - tanstackStart, viteReact, tailwindcss, tsConfigPaths, nitro (build-only using cloudflare as a default target),
//     componentTagger (dev-only), VITE_* env injection, @ path alias, React/TanStack dedupe,
//     error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
  nitro: {
    preset: "netlify",
  },
  plugins: [
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.ico", "apple-touch-icon.png", "og_image.png"],
      manifest: {
        name: "DoctorCorpo GO",
        short_name: "DoctorCorpo GO",
        description: "Agendamento online prático para procedimentos odontológicos e estéticos de alta performance.",
        start_url: "/client",
        display: "standalone",
        background_color: "#09090b",
        theme_color: "#0f766e",
        orientation: "portrait",
        scope: "/client",
        icons: [
          {
            src: "/og_image.png?v=6",
            sizes: "192x192",
            type: "image/png",
            purpose: "any maskable"
          },
          {
            src: "/og_image.png?v=6",
            sizes: "512x512",
            type: "image/png",
            purpose: "any maskable"
          }
        ],
        categories: ["medical", "health", "lifestyle"],
        shortcuts: [
          {
            name: "Agendar Horário",
            short_name: "Agendar",
            description: "Fazer um novo agendamento",
            url: "/client?t=default",
            icons: [{ src: "/og_image.png?v=6", sizes: "192x192" }]
          },
          {
            name: "Meus Agendamentos",
            short_name: "Agendamentos",
            description: "Ver meus agendamentos",
            url: "/client?t=default",
            icons: [{ src: "/og_image.png?v=6", sizes: "192x192" }]
          }
        ]
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"],
        // Não cachear rotas de admin/login - só área do cliente
        navigateFallbackDenylist: [/^\/admin/, /^\/login/],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/jivbwqghmiwxgrljkmrp\.supabase\.co\/.*/i,
            handler: "NetworkFirst",
            options: {
              cacheName: "supabase-api",
              expiration: {
                maxEntries: 100,
                maxAgeSeconds: 60 * 60 * 24 // 24 hours
              },
              networkTimeoutSeconds: 10
            }
          },
          {
            urlPattern: /^https:\/\/images\.unsplash\.com\/.*/i,
            handler: "CacheFirst",
            options: {
              cacheName: "unsplash-images",
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 60 * 60 * 24 * 30 // 30 days
              }
            }
          }
        ]
      },
      devOptions: {
        enabled: true
      }
    })
  ]
});
