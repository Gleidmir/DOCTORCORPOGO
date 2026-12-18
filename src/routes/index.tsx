import { createFileRoute } from "@tanstack/react-router";
import { LandingPage } from "@/components/landing/LandingPage";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "DoctorCorpo GO — Clínica de Estética & Odontologia" },
      {
        name: "description",
        content:
          "Agende sua consulta ou procedimento de estética online em poucos cliques. Simples, rápido e no seu controle.",
      },
      { property: "og:title", content: "DoctorCorpo GO — Clínica de Estética & Odontologia" },
      {
        property: "og:description",
        content:
          "Elimine a espera. Agende seus procedimentos de harmonização facial, odontologia e estética em tempo real.",
      },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "https://doctorcorpogo.netlify.app/og_image.png?v=6" },
      { property: "og:image:secure_url", content: "https://doctorcorpogo.netlify.app/og_image.png?v=6" },
      { property: "og:image:type", content: "image/png" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "DoctorCorpo GO — Clínica de Estética & Odontologia" },
      {
        name: "twitter:description",
        content:
          "Elimine a espera. Agende seus procedimentos de harmonização facial, odontologia e estética em tempo real.",
      },
      { name: "twitter:image", content: "https://doctorcorpogo.netlify.app/og_image.png?v=6" },
      { name: "keywords", content: "dentista, clinica de estetica, harmonização facial, preenchimento labial, botox, odontologia, clareamento dental, doctorcorpogo, doctorcorpo, agendamento de consulta, estetica goiás" },
      { name: "robots", content: "index, follow" },
    ],
    links: [
      {
        rel: "canonical",
        href: "https://doctorcorpogo.netlify.app/",
      },
      {
        rel: "manifest",
        href: "/manifest.json",
      },
      {
        rel: "icon",
        type: "image/png",
        href: "/og_image.png?v=6",
      },
      {
        rel: "apple-touch-icon",
        href: "/apple-touch-icon.png?v=6",
      },
    ],
  }),
  component: LandingPage,
});
