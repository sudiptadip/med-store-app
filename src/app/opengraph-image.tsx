import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const alt = "Upgrade Pharma — Put your pharmacy stock and drug licence online";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default async function OpenGraphImage() {
  const logoBuffer = await readFile(
    join(process.cwd(), "public/brand/upgrade-pharma-logo.png")
  );
  const logoDataUri = `data:image/png;base64,${logoBuffer.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#0b1622",
          color: "#ffffff",
          padding: "64px 72px",
          fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif",
        }}
      >
        {/* Top bar: Brand mark + domain badge */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={logoDataUri}
              alt="Upgrade Pharma"
              width={60}
              height={60}
              style={{
                width: 60,
                height: 60,
                borderRadius: 16,
                border: "2px solid #2dd4bf",
              }}
            />
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: 30, fontWeight: 700, letterSpacing: "-0.02em" }}>
                Upgrade Pharma
              </span>
              <span style={{ fontSize: 16, color: "#94a3b8", marginTop: 2 }}>
                A Unit of Krishna Industries
              </span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              border: "1px solid #334155",
              borderRadius: 999,
              padding: "10px 20px",
              fontSize: 16,
              color: "#5eead4",
              backgroundColor: "rgba(15, 118, 110, 0.16)",
            }}
          >
            Built for Indian Medical Stores
          </div>
        </div>

        {/* Center headline */}
        <div style={{ display: "flex", flexDirection: "column", maxWidth: 920 }}>
          <div
            style={{
              fontSize: 64,
              fontWeight: 700,
              lineHeight: 1.08,
              letterSpacing: "-0.03em",
              color: "#ffffff",
            }}
          >
            Put your pharmacy stock online. Share one clean link.
          </div>
          <div
            style={{
              fontSize: 24,
              lineHeight: 1.4,
              color: "#cbd5e1",
              marginTop: 22,
            }}
          >
            Excel stock upload · Form 20/21 licences · Registered pharmacist · MRP, PTR &amp; PTC prices · Counter QR
          </div>
        </div>

        {/* Footer strip */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid #1e293b",
            paddingTop: 24,
            fontSize: 18,
            color: "#94a3b8",
          }}
        >
          <span style={{ color: "#e2e8f0", fontWeight: 600 }}>
            /store/your-pharmacy-name
          </span>
          <span>Instant store setup · English &amp; Hindi</span>
        </div>
      </div>
    ),
    size
  );
}
