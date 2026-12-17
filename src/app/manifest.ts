import type { MetadataRoute } from "next";
import { SITE_NAME } from "@/lib/seo";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE_NAME}: contas de jogos e Valorant Points`,
    short_name: SITE_NAME,
    description: "Contas de Valorant, Steam e Fortnite e Valorant Points com pagamento no PIX.",
    start_url: "/",
    display: "standalone",
    background_color: "#131313",
    theme_color: "#131313",
    lang: "pt-BR",
    icons: [{ src: "/icon.png", sizes: "64x64", type: "image/png" }],
  };
}
