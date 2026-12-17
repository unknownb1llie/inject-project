import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt =
  "Inject: contas de Valorant, Steam e Fortnite e Valorant Points no PIX";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  const [mark, regular, semibold] = await Promise.all([
    readFile(join(process.cwd(), "public/brand/mark.png")),
    readFile(join(process.cwd(), "src/app/fonts/Geist-Regular.ttf")),
    readFile(join(process.cwd(), "src/app/fonts/Geist-SemiBold.ttf")),
  ]);
  const markSrc = `data:image/png;base64,${mark.toString("base64")}`;
  return new ImageResponse(
    <div
      style={{
        fontFamily: "Geist",
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        background: "#131313",
        color: "#f4f2f0",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders plain img only */}
        <img src={markSrc} width={78} height={60} alt="" />
        <span style={{ fontSize: 44, fontWeight: 600, letterSpacing: -1.5 }}>
          Inject
        </span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <span
          style={{
            fontSize: 84,
            fontWeight: 600,
            lineHeight: 1,
            letterSpacing: -3,
          }}
        >
          Contas de Valorant, Steam e Fortnite
        </span>
        <span style={{ fontSize: 36, color: "#96969c" }}>
          Pague no PIX. Login entregue na hora.
        </span>
      </div>
      <div style={{ display: "flex", gap: 14 }}>
        {["Entrega automática", "Valorant Points", "Suporte no WhatsApp"].map(
          (tag) => (
            <span
              key={tag}
              style={{
                display: "flex",
                padding: "12px 26px",
                borderRadius: 999,
                background:
                  tag === "Entrega automática" ? "#ff0a8c" : "#212121",
                fontSize: 28,
              }}
            >
              {tag}
            </span>
          ),
        )}
      </div>
    </div>,
    {
      ...size,
      fonts: [
        { name: "Geist", data: regular, weight: 400, style: "normal" },
        { name: "Geist", data: semibold, weight: 600, style: "normal" },
      ],
    },
  );
}
