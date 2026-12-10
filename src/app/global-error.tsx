"use client";

/** Last resort: replaces the whole document, so it cannot rely on the layout or its styles. */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeContent: "center", padding: 24, background: "#f7f5f0", color: "#20211f", fontFamily: "Georgia, serif" }}>
        <title>Something went wrong — ESTORA</title>
        <main>
          <p style={{ letterSpacing: "0.3em" }}>ESTORA</p>
          <h1 style={{ fontWeight: 400, fontSize: "2.5rem" }}>Something went wrong.</h1>
          <button type="button" onClick={() => retry()} style={{ padding: "14px 24px", background: "#20211f", color: "#f7f5f0", border: 0, font: "inherit", cursor: "pointer" }}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
