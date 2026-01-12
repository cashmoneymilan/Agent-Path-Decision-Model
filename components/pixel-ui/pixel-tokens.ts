// Pixel HUD UI Kit - Design Tokens
// Minecraft minimap-inspired dark simulation dashboard theme

export const pixelTokens = {
  // Color Palette
  colors: {
    // Frame colors (beveled metal)
    frameDark: "#1a1a1a",
    frameMid: "#2a2a2a",
    frameLight: "#4a4a4a",
    frameHighlight: "#5a5a5a",

    // Surface colors
    surfaceDeep: "#0d0d0d",
    surfaceDark: "#141414",
    surfaceMid: "#1e1e1e",

    // Accent - Natural Green (primary)
    accentGreen: "#4a7c23",
    accentGreenLight: "#6b9f3a",
    accentGreenDark: "#2d4d14",
    accentGreenMuted: "#3d6620",

    // Warning - Amber
    accentAmber: "#b5890a",
    accentAmberLight: "#d4a520",
    accentAmberDark: "#8a6508",

    // Negative - Muted Red
    accentRed: "#8b3a3a",
    accentRedLight: "#a55050",
    accentRedDark: "#5c2525",

    // Text
    textPrimary: "#e5e5e5",
    textSecondary: "#a0a0a0",
    textMuted: "#666666",
    textDark: "#444444",
  },

  // Spacing (pixel-perfect)
  spacing: {
    xs: "2px",
    sm: "4px",
    md: "8px",
    lg: "12px",
    xl: "16px",
  },

  // Border rules
  borders: {
    frame: "1px solid",
    inset: "2px solid",
    segment: "1px solid",
  },

  // Border radius (minimal for pixel look)
  radius: {
    none: "0px",
    sm: "2px",
    md: "4px",
  },
} as const

export type PixelTokens = typeof pixelTokens
