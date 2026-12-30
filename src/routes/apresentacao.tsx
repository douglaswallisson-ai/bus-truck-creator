import { createFileRoute, redirect } from "@tanstack/react-router";
import { LOJA } from "@/lib/loja";
import { CommercialDeck } from "@/components/presentation/commercial-deck";

type PresentationSearch = { slide: number; print: boolean };

export const Route = createFileRoute("/apresentacao")({
  validateSearch: (search: Record<string, unknown>): PresentationSearch => {
    const requested = Number(search.slide);
    return {
      slide: Number.isFinite(requested) && requested >= 1 ? Math.floor(requested) : 1,
      print: search.print === true || search.print === "" || search.print === "true",
    };
  },
  beforeLoad: () => {
    if (LOJA) throw redirect({ to: "/" });
  },
  head: () => ({
    meta: [
      { title: "Apresentação comercial | SS Telemática" },
      { name: "description", content: "Apresentação comercial da SS Telemática: inteligência que transforma dados da frota em decisões e planos de ação." },
      { property: "og:title", content: "Apresentação comercial | SS Telemática" },
      { property: "og:description", content: "Conheça a proposta da SS Telemática para controle, engajamento e decisão na gestão de frotas." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" },
    ],
  }),
  component: CommercialDeck,
});
