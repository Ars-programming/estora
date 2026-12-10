import { ImageResponse } from "next/og";

export const alt = "ESTORA — Exceptional residences, thoughtfully presented";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px",
          background: "#20211F",
          color: "#F7F5F0",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          <svg width="56" height="70" viewBox="0 0 32 40" fill="none" stroke="#C9AE88" strokeWidth="1.5">
            <path d="M1 39V16a15 15 0 0 1 30 0v23Z" />
            <path d="M22 13H11v18h11M11 22h8" />
          </svg>
          <div style={{ fontSize: 40, letterSpacing: 18 }}>ESTORA</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 76, lineHeight: 1.05, maxWidth: 900 }}>Exceptional residences, thoughtfully presented.</div>
          <div style={{ marginTop: 32, fontSize: 24, color: "#A58B68", letterSpacing: 4 }}>
            DEMONSTRATION COLLECTION · FICTIONAL LISTINGS
          </div>
        </div>
      </div>
    ),
    size,
  );
}
