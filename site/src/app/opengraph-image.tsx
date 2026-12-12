import { ImageResponse } from "next/og";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "StateFlip — Every UI state. One shortcut.";
// OG renderer cannot inherit CSS variables; these mirror the frame-system tokens.
const palette = { bg: "#0A0A09", fg: "#EDEAE3", muted: "#9A968D", signal: "#FF4D14", line: "rgba(237,234,227,0.09)" };
export default function OgImage() {
  return new ImageResponse(<div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: palette.bg, color: palette.fg, padding: "48px 64px", fontFamily: "sans-serif" }}>
    <div style={{ display: "flex", justifyContent: "space-between", borderBottom: `1px solid ${palette.line}`, paddingBottom: 24 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{ width: 20, height: 20, border: `1px solid ${palette.fg}`, borderBottom: `10px solid ${palette.signal}` }} />
        <span style={{ fontSize: 24 }}>stateflip</span>
      </div>
      <span style={{ fontSize: 16, color: palette.muted }}>REACT DEV TOOL / v0.1</span>
    </div>
    <div style={{ display: "flex", flexDirection: "column", fontSize: 112, letterSpacing: -7, lineHeight: .92 }}>
      <span>Every UI state.</span>
      <span style={{ color: palette.signal }}>One shortcut.</span>
    </div>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: `1px solid ${palette.line}`, paddingTop: 28 }}>
      <span style={{ color: palette.signal, fontSize: 40, letterSpacing: -2 }}>In your real app.</span>
      <span style={{ fontSize: 20, color: palette.muted }}>Ctrl + Shift + U</span>
    </div>
  </div>, size);
}
