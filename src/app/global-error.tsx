"use client";

export default function GlobalError({ unstable_retry }: { error: Error & { digest?: string }; unstable_retry: () => void }) {
  return (
    <html lang="tr">
      <body>
        <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#f5f7fb", padding: 24, fontFamily: "system-ui, sans-serif" }}>
          <section style={{ maxWidth: 520, border: "1px solid #dfe5ef", borderRadius: 24, background: "white", padding: 32, textAlign: "center" }}>
            <p style={{ color: "#2457d6", fontWeight: 800, fontSize: 12 }}>KAMPÜSÜM</p>
            <h1 style={{ margin: "12px 0 0", color: "#13213c", fontSize: 28 }}>Uygulama yeniden bağlanmalı.</h1>
            <p style={{ color: "#63708a", lineHeight: 1.6 }}>Bilgilerin güvende. Sayfayı güvenli biçimde yeniden yükleyebilirsin.</p>
            <button type="button" onClick={unstable_retry} style={{ marginTop: 16, border: 0, borderRadius: 12, background: "#13213c", color: "white", padding: "12px 18px", fontWeight: 800, cursor: "pointer" }}>Yeniden dene</button>
          </section>
        </main>
      </body>
    </html>
  );
}
