import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt =
  "FreeLink — Shorten links. Own your data. Free forever.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          background: "linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: 18,
              background: "rgba(255,255,255,0.16)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 40,
              fontWeight: 700,
            }}
          >
            {"</>"}
          </div>
          <div style={{ fontSize: 44, fontWeight: 700, letterSpacing: -1 }}>
            FreeLink
          </div>
        </div>

        <div
          style={{
            marginTop: 56,
            fontSize: 76,
            fontWeight: 800,
            lineHeight: 1.05,
            letterSpacing: -2,
            maxWidth: 980,
          }}
        >
          Shorten links. Own your data.
        </div>

        <div
          style={{
            marginTop: 28,
            fontSize: 34,
            fontWeight: 500,
            opacity: 0.9,
            maxWidth: 900,
          }}
        >
          A free, open-source, privacy-first Bitly alternative.
        </div>

        <div
          style={{
            marginTop: "auto",
            display: "flex",
            gap: 16,
            fontSize: 24,
            fontWeight: 600,
          }}
        >
          {[
            "Edge-fast redirects",
            "Private click analytics",
            "No IP addresses stored",
          ].map((chip) => (
            <div
              key={chip}
              style={{
                display: "flex",
                padding: "12px 22px",
                borderRadius: 999,
                background: "rgba(255,255,255,0.16)",
              }}
            >
              {chip}
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
