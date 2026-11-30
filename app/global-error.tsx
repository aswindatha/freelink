"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          fontFamily:
            'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif',
          background: "#fafafa",
          color: "#18181b",
          padding: 24,
        }}
      >
        <main
          style={{
            maxWidth: 440,
            textAlign: "center",
            border: "1px solid #e4e4e7",
            borderRadius: 16,
            background: "#fff",
            padding: "40px 32px",
          }}
        >
          <h1 style={{ fontSize: 22, margin: "0 0 8px", letterSpacing: "-.01em" }}>
            Something went wrong
          </h1>
          <p style={{ color: "#71717a", fontSize: 14, lineHeight: 1.6, margin: "0 0 24px" }}>
            A critical error occurred while loading the page. Please try again.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              padding: "10px 18px",
              borderRadius: 8,
              fontSize: 14,
              fontWeight: 600,
              border: "none",
              cursor: "pointer",
              background: "#4f46e5",
              color: "#fff",
            }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
