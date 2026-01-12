"use client"

import { memo, useMemo } from "react"

interface MinimapTileProps {
  type: "grass" | "path" | "tree" | "water" | "trail" | "start" | "goal"
  x: number
  y: number
  heatValue?: number
  timeOfDay: "morning" | "noon" | "evening" | "night"
  neighbors?: {
    north?: string
    south?: string
    east?: string
    west?: string
  }
}

// Seeded PRNG for deterministic micro-tiles
function seededRandom(seed: number): number {
  const x = Math.sin(seed) * 10000
  return x - Math.floor(x)
}

function hash(x: number, y: number, type: string): number {
  return x * 73856093 + y * 19349663 + type.charCodeAt(0) * 83492791
}

const TERRAIN_COLORS = {
  grass: {
    morning: ["#3a5a3a", "#355535", "#405f40", "#2d4a2d", "#426342"],
    noon: ["#2a4a2a", "#254525", "#304f30", "#203a20", "#355335"],
    evening: ["#354a35", "#304530", "#3a5040", "#293529", "#3d4a3d"],
    night: ["#152a1a", "#102510", "#1a3020", "#0a1a0f", "#1d2d1d"],
  },
  path: {
    morning: ["#5a5a5a", "#505050", "#656565", "#4a4a4a", "#606060"],
    noon: ["#4a4a4a", "#404040", "#555555", "#3a3a3a", "#505050"],
    evening: ["#4a4545", "#403535", "#555050", "#3a3030", "#4d4242"],
    night: ["#2a2a2a", "#202020", "#353535", "#1a1a1a", "#2d2d2d"],
  },
  water: {
    morning: ["#2a5a7a", "#255570", "#306580", "#1a4a6a", "#2d6080"],
    noon: ["#2a6a8a", "#256080", "#307590", "#1a5a7a", "#2f6f8f"],
    evening: ["#3a4a6a", "#354560", "#405570", "#2a3a5a", "#3d4d6d"],
    night: ["#1a2a4a", "#152540", "#203050", "#0a1a3a", "#1d2d4d"],
  },
  tree: {
    morning: ["#3a6a4a", "#356545", "#407550", "#2a5a3a", "#3f6f4f"],
    noon: ["#2a5a3a", "#255535", "#306040", "#1a4a2a", "#2f5f3f"],
    evening: ["#3a5a3a", "#355535", "#406040", "#2a4a2a", "#3d5d3d"],
    night: ["#1a3a2a", "#153525", "#204030", "#0a2a1a", "#1d3d2d"],
  },
  trail: {
    morning: ["#4a5a4a", "#455545", "#506050", "#3a4a3a", "#4d5d4d"],
    noon: ["#3a4a3a", "#354535", "#405040", "#2a3a2a", "#3d4d3d"],
    evening: ["#3a4535", "#354030", "#404540", "#2a3025", "#3d4238"],
    night: ["#1a2a1a", "#152515", "#203020", "#0a1a0a", "#1d2d1d"],
  },
}

export const MinimapTile = memo(({ type, x, y, heatValue = 0, timeOfDay, neighbors }: MinimapTileProps) => {
  const microTiles = useMemo(() => {
    if (type === "start" || type === "goal") {
      return null
    }

    const seed = hash(x, y, type)
    const tiles: string[][] = []
    const terrainType = type === "trail" ? "trail" : type
    const colors = TERRAIN_COLORS[terrainType]?.[timeOfDay] || TERRAIN_COLORS.grass[timeOfDay]

    // Generate 8x8 micro-tile grid with enhanced depth
    for (let my = 0; my < 8; my++) {
      tiles[my] = []
      for (let mx = 0; mx < 8; mx++) {
        const microSeed = seed + mx * 127 + my * 311
        const rand = seededRandom(microSeed)

        const colorIndex = Math.floor(rand * colors.length)
        let baseColor = colors[colorIndex]

        if (type === "grass" || type === "trail") {
          // Varied greens with dithering pattern
          if (seededRandom(microSeed + 1) > 0.85) {
            baseColor = darkenColor(baseColor, 8)
          }
          // Occasional light highlight pixels
          if (seededRandom(microSeed + 2) > 0.93) {
            baseColor = lightenColor(baseColor, 12)
          }
          // Dark patches for organic look
          if (seededRandom(microSeed + 7) > 0.95) {
            baseColor = darkenColor(baseColor, 15)
          }
          // Trail has worn look
          if (type === "trail") {
            baseColor = lightenColor(baseColor, 5)
            if (mx >= 2 && mx <= 5) {
              baseColor = lightenColor(baseColor, 4)
            }
          }
        } else if (type === "water") {
          const distFromCenter = Math.abs(mx - 3.5) + Math.abs(my - 3.5)
          if (distFromCenter < 2) {
            baseColor = darkenColor(baseColor, 12) // Deeper center
          }
          // Subtle wave pattern
          if ((mx + my + Math.floor(seededRandom(microSeed + 3) * 3)) % 4 === 0) {
            baseColor = lightenColor(baseColor, 8)
          }
          // Shoreline detection - darker at edges touching grass
          if (my === 0 || my === 7 || mx === 0 || mx === 7) {
            baseColor = darkenColor(baseColor, 10)
          }
        } else if (type === "tree") {
          const distFromCenter = Math.sqrt(Math.pow(mx - 3.5, 2) + Math.pow(my - 3.5, 2))
          if (distFromCenter < 2) {
            baseColor = darkenColor(baseColor, 15) // Dark canopy core
          } else if (distFromCenter > 3) {
            // Edge highlights
            if (seededRandom(microSeed + 4) > 0.6) {
              baseColor = lightenColor(baseColor, 10)
            }
          }
          // Top-left light source simulation
          if (mx <= 2 && my <= 2) {
            baseColor = lightenColor(baseColor, 6)
          }
          if (mx >= 5 && my >= 5) {
            baseColor = darkenColor(baseColor, 6)
          }
        } else if (type === "path") {
          if (seededRandom(microSeed + 5) > 0.82) {
            baseColor = lightenColor(baseColor, 18)
          } else if (seededRandom(microSeed + 6) > 0.88) {
            baseColor = darkenColor(baseColor, 12)
          }
          // Lighter center strip (worn walking area)
          if (mx >= 2 && mx <= 5) {
            baseColor = lightenColor(baseColor, 6)
          }
          // Edge darkening for depth
          if (mx === 0 || mx === 7) {
            baseColor = darkenColor(baseColor, 8)
          }
        }

        tiles[my][mx] = baseColor
      }
    }

    return tiles
  }, [x, y, type, timeOfDay])

  // Heatmap overlay with gradient edges
  const heatOverlay = useMemo(() => {
    if (heatValue === 0) return null
    const intensity = Math.min(heatValue / 5, 1)

    if (intensity < 0.3) {
      return "radial-gradient(circle, rgba(255, 255, 0, 0.35) 0%, rgba(255, 255, 0, 0.1) 70%, transparent 100%)"
    } else if (intensity < 0.7) {
      return "radial-gradient(circle, rgba(255, 165, 0, 0.45) 0%, rgba(255, 165, 0, 0.15) 70%, transparent 100%)"
    } else {
      return "radial-gradient(circle, rgba(255, 50, 50, 0.55) 0%, rgba(255, 50, 50, 0.2) 70%, transparent 100%)"
    }
  }, [heatValue])

  if (type === "start") {
    return (
      <div className="relative w-full h-full">
        {/* Glow layer */}
        <div
          className="absolute inset-[-25%] animate-pulse"
          style={{
            background: "radial-gradient(circle, rgba(59, 130, 246, 0.4) 0%, transparent 70%)",
            animationDuration: "1.5s",
          }}
        />
        {/* Outer ring */}
        <div className="absolute inset-[10%] bg-blue-600 border border-blue-400" />
        {/* Inner highlight */}
        <div className="absolute inset-[25%] bg-blue-400" />
        {/* Center bright spot */}
        <div className="absolute inset-[40%] bg-blue-300" />
        {/* Top-left highlight */}
        <div className="absolute top-[15%] left-[15%] w-[20%] h-[20%] bg-blue-200 opacity-60" />
      </div>
    )
  }

  if (type === "goal") {
    return (
      <div className="relative w-full h-full">
        {/* Glow layer */}
        <div
          className="absolute inset-[-25%] animate-pulse"
          style={{
            background: "radial-gradient(circle, rgba(249, 115, 22, 0.4) 0%, transparent 70%)",
            animationDuration: "1.5s",
          }}
        />
        {/* Outer ring */}
        <div className="absolute inset-[10%] bg-orange-600 border border-orange-400" />
        {/* Inner highlight */}
        <div className="absolute inset-[25%] bg-orange-400" />
        {/* Center bright spot */}
        <div className="absolute inset-[40%] bg-orange-300" />
        {/* Top-left highlight */}
        <div className="absolute top-[15%] left-[15%] w-[20%] h-[20%] bg-orange-200 opacity-60" />
      </div>
    )
  }

  return (
    <div className="relative w-full h-full">
      {/* Micro-tile grid */}
      {microTiles && (
        <div className="grid grid-cols-8 grid-rows-8 w-full h-full" style={{ imageRendering: "pixelated" }}>
          {microTiles.flat().map((color, idx) => (
            <div key={idx} style={{ backgroundColor: color }} className="w-full h-full" />
          ))}
        </div>
      )}

      {/* Heatmap overlay with gradient fade */}
      {heatOverlay && <div className="absolute inset-0 pointer-events-none" style={{ background: heatOverlay }} />}

      <div
        className="absolute top-0 left-0 w-full h-[1px] pointer-events-none"
        style={{ backgroundColor: "rgba(255,255,255,0.08)" }}
      />
      <div
        className="absolute top-0 left-0 w-[1px] h-full pointer-events-none"
        style={{ backgroundColor: "rgba(255,255,255,0.06)" }}
      />
      <div
        className="absolute bottom-0 right-0 w-full h-[1px] pointer-events-none"
        style={{ backgroundColor: "rgba(0,0,0,0.2)" }}
      />
      <div
        className="absolute bottom-0 right-0 w-[1px] h-full pointer-events-none"
        style={{ backgroundColor: "rgba(0,0,0,0.15)" }}
      />
    </div>
  )
})

MinimapTile.displayName = "MinimapTile"

// Helper functions for color manipulation
function lightenColor(hex: string, amount: number): string {
  const num = Number.parseInt(hex.slice(1), 16)
  const r = Math.min(255, ((num >> 16) & 255) + amount)
  const g = Math.min(255, ((num >> 8) & 255) + amount)
  const b = Math.min(255, (num & 255) + amount)
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`
}

function darkenColor(hex: string, amount: number): string {
  const num = Number.parseInt(hex.slice(1), 16)
  const r = Math.max(0, ((num >> 16) & 255) - amount)
  const g = Math.max(0, ((num >> 8) & 255) - amount)
  const b = Math.max(0, (num & 255) - amount)
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`
}
