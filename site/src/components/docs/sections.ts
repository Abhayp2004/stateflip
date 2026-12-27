import { ClipboardCheck, Braces, Download, Grid3x3, Keyboard, Layers, Link2, PackageCheck, PanelsTopLeft, SlidersHorizontal } from "lucide-react";

export const SECTIONS = [
  { id: "install", label: "Install", icon: Download },
  { id: "provider", label: "Wrap the tree", icon: Layers },
  { id: "useuistate", label: "useUIState", icon: Braces },
  { id: "boundary", label: "StateBoundary", icon: PanelsTopLeft },
  { id: "toggles", label: "Global toggles", icon: SlidersHorizontal },
  { id: "workflows", label: "Testing workflows", icon: ClipboardCheck },
  { id: "matrix", label: "Edge-case matrix", icon: Grid3x3 },
  { id: "share", label: "Share links", icon: Link2 },
  { id: "production", label: "Production", icon: PackageCheck },
  { id: "shortcuts", label: "Keyboard shortcuts", icon: Keyboard },
] as const;
