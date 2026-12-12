"use client";

export default function GlobalError({
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100vh", background: "#0B0B0A", color: "#F5F3EE", display: "flex", alignItems: "center", justifyContent: "center", padding: 24, fontFamily: "system-ui, sans-serif" }}>
        <main style={{ width: "100%", maxWidth: 320, textAlign: "center" }}>
          <p style={{ fontSize: 13, fontWeight: 700, letterSpacing: "0.2em", color: "#F5F5F7", margin: 0 }}>STRYK</p>
          <h1 style={{ marginTop: 16, fontSize: 24, fontWeight: 600 }}>Something went wrong</h1>
          <p style={{ marginTop: 8, fontSize: 15, lineHeight: 1.5, color: "rgba(245,243,238,0.72)" }}>Your card and games are safe. Check your connection and try again.</p>
          <button
            type="button"
            onClick={() => unstable_retry()}
            style={{ marginTop: 32, height: 48, width: "100%", border: 0, borderRadius: 999, background: "#F5F5F7", color: "#0A0A0B", fontSize: 15, fontWeight: 600 }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
