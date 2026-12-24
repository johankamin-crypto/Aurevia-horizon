import { ImageResponse } from "next/og";
import { common } from "@/lib/i18n/messages/common";
import { getI18n } from "@/lib/i18n/server";

/** Image d'aperçu au partage (réseaux sociaux, messageries) : 1200 × 630, couleurs de la marque. */
export const alt = common.fr.meta.ogAlt;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage() {
  const { t } = await getI18n();
  const M = t.common.meta;
  const arcs = Array.from({ length: 9 }, (_, i) => 120 + i * 46);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#0b1830", color: "#ffffff", padding: "72px 80px", position: "relative" }}>
        <svg width="1200" height="630" viewBox="0 0 1200 630" style={{ position: "absolute", left: 0, top: 0 }}>
          {arcs.map((r, i) => (
            <circle key={r} cx="960" cy="640" r={r} fill="none" stroke="#fdba74" strokeOpacity={0.32 - i * 0.03} strokeWidth="2" />
          ))}
          <circle cx="960" cy="640" r="92" fill="#ea580c" />
          <line x1="0" y1="630" x2="1200" y2="630" stroke="#fdba74" strokeWidth="6" />
        </svg>
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <svg width="88" height="88" viewBox="0 0 32 32">
            <path d="M5 27 L16 5 L27 27" fill="none" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M3.5 21.5 C 10 16.5, 20 15.5, 29.5 19" fill="none" stroke="#fdba74" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
          <div style={{ display: "flex", fontSize: 76, fontWeight: 800, letterSpacing: -2 }}>
            <span>Aurevia&nbsp;</span>
            <span style={{ color: "#fdba74" }}>Horizon</span>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18, maxWidth: 720 }}>
          <div style={{ fontSize: 50, fontWeight: 700, lineHeight: 1.15 }}>{M.ogTagline}</div>
          <div style={{ fontSize: 28, color: "#d3dff2", lineHeight: 1.4 }}>{M.ogText}</div>
        </div>
      </div>
    ),
    size,
  );
}
