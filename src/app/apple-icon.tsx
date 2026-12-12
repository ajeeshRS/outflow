import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Home-screen icon: the vault diamond, white on ink. iOS rounds the corners itself. */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#141414" }}>
        <svg width="112" height="112" viewBox="0 0 40 40">
          <path
            fill="#ffffff"
            fillRule="evenodd"
            d="M17.2 2.9a4 4 0 0 1 5.6 0l14.3 14.3a4 4 0 0 1 0 5.6L22.8 37.1a4 4 0 0 1-5.6 0L2.9 22.8a4 4 0 0 1 0-5.6L17.2 2.9ZM20 13.6 13.6 20l6.4 6.4 6.4-6.4L20 13.6Z"
          />
        </svg>
      </div>
    ),
    size,
  );
}
