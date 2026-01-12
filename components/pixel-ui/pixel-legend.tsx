"use client"

interface LegendItem {
  type: "path" | "grass" | "water" | "tree" | "start" | "goal"
  label: string
}

const LEGEND_ITEMS: LegendItem[] = [
  { type: "path", label: "PATH" },
  { type: "grass", label: "GRASS" },
  { type: "water", label: "WATER" },
  { type: "tree", label: "TREE" },
  { type: "start", label: "START" },
  { type: "goal", label: "GOAL" },
]

const TILE_COLORS: Record<string, { bg: string; border: string; shape?: "circle" }> = {
  path: { bg: "#3a3a3a", border: "#4a4a4a" },
  grass: { bg: "#1a3a2a", border: "#2a4a3a" },
  water: { bg: "#1a4a6a", border: "#2a5a7a" },
  tree: { bg: "#1a4a2a", border: "#2a5a3a", shape: "circle" },
  start: { bg: "#2a4a8a", border: "#3a5a9a" },
  goal: { bg: "#8a5a2a", border: "#9a6a3a" },
}

export function PixelLegend() {
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        gap: "8px",
        padding: "8px",
        background: "#0d0d0d",
        border: "2px solid #0a0a0a",
        borderTopColor: "#2a2a2a",
        borderLeftColor: "#2a2a2a",
      }}
    >
      {LEGEND_ITEMS.map((item) => {
        const colors = TILE_COLORS[item.type]
        return (
          <div key={item.type} className="flex items-center gap-1.5">
            <div
              style={{
                width: "12px",
                height: "12px",
                background: colors.bg,
                border: `1px solid ${colors.border}`,
                borderRadius: colors.shape === "circle" ? "50%" : "0",
                boxShadow: "inset 1px 1px 0 rgba(255,255,255,0.1), inset -1px -1px 0 rgba(0,0,0,0.2)",
                imageRendering: "pixelated",
              }}
            />
            <span
              style={{
                fontSize: "8px",
                color: "#888888",
                fontFamily: "monospace",
                letterSpacing: "0.1em",
              }}
            >
              {item.label}
            </span>
          </div>
        )
      })}
    </div>
  )
}
