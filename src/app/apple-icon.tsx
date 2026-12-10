import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** The icon when someone adds the site to an iPhone's home screen. */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#20211F" }}>
        <svg width="180" height="180" viewBox="0 0 64 64" fill="none" strokeWidth="2.5">
          <path d="M17 53V28a15 15 0 0 1 30 0v25Z" stroke="#F7F5F0" />
          <path d="M38 25H27v20h11M27 35h8" stroke="#C9AE88" />
        </svg>
      </div>
    ),
    size,
  );
}
