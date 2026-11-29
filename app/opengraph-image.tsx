import { ImageResponse } from "next/og";

export const alt = "SOLE DISTRICT — Your Sole. Your Statement.";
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
          justifyContent: "space-between",
          background: "#171717",
          color: "white",
          padding: 70,
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 34,
            fontWeight: 900,
            letterSpacing: 2,
            color: "#c7f36b",
          }}
        >
          THE SNEAKER CULTURE DESTINATION
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              display: "flex",
              fontSize: 150,
              fontWeight: 900,
              lineHeight: 1,
              letterSpacing: -6,
            }}
          >
            SOLE
            <span style={{ color: "#c7f36b" }}>.</span>
            DISTRICT
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 24,
              fontSize: 38,
              color: "rgba(255,255,255,0.6)",
            }}
          >
            Your Sole. Your Statement.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            fontSize: 26,
            color: "rgba(255,255,255,0.45)",
          }}
        >
          Tugas kelompok: Muhammad Rizki, Siti Nur Azzahrah &amp; Sri Wulandari
        </div>
      </div>
    ),
    size
  );
}