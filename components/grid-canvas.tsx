"use client"

import { useEffect, useRef, useState, useMemo, useCallback, memo } from "react"
import { Clock, Navigation, Crosshair } from "lucide-react"
import { MinimapTile } from "./minimap-tile"
import { PixelPanel, PixelBadge, PixelLegend, PixelDivider } from "./pixel-ui"

interface GridCanvasProps {
  gridSize: number
  start: { x: number; y: number }
  goal: { x: number; y: number }
  officialPath: { x: number; y: number }[]
  shortcutPath: { x: number; y: number }[]
  chosenPath?: { x: number; y: number }[]
}

type TileType = "grass" | "path" | "tree" | "water" | "trail"

interface EnvironmentTile {
  x: number
  y: number
  type: TileType
}

interface TrailPoint {
  x: number
  y: number
  timestamp: number
}

interface Footstep {
  x: number
  y: number
  angle: number
  timestamp: number
  isLeft: boolean
}

type TimeOfDay = "morning" | "noon" | "evening" | "night"

interface TimeColors {
  sky: string
  grass: string
  grassVariation: number
  path: string
  shadow: string
  ambient: number
  treeColor: string
  treeShadow: string
  water: string
  waterHighlight: string
}

const PARK_NAMES = [
  "Willowbrook Park",
  "Cedar Ridge Trail",
  "Maple Grove Commons",
  "Pinewood Nature Reserve",
  "Riverside Meadows",
  "Oak Valley Gardens",
  "Sunstone Park",
  "Birchwood Crossing",
  "Evergreen Hills",
  "Lakeside Commons",
]

const TIME_COLORS: Record<TimeOfDay, TimeColors> = {
  morning: {
    sky: "#1a1a2e",
    grass: "#2d4a3a",
    grassVariation: 15,
    path: "#4a4a4a",
    shadow: "rgba(255, 200, 100, 0.1)",
    ambient: 0.7,
    treeColor: "#2a5a3a",
    treeShadow: "rgba(255, 150, 50, 0.3)",
    water: "#1a4a6a",
    waterHighlight: "rgba(255, 200, 150, 0.3)",
  },
  noon: {
    sky: "#0f0f1a",
    grass: "#1a3a2a",
    grassVariation: 10,
    path: "#3a3a3a",
    shadow: "rgba(0, 0, 0, 0.4)",
    ambient: 1.0,
    treeColor: "#1a4a2a",
    treeShadow: "rgba(0, 0, 0, 0.5)",
    water: "#1a5a7a",
    waterHighlight: "rgba(255, 255, 255, 0.2)",
  },
  evening: {
    sky: "#1a0a1a",
    grass: "#2a3a2a",
    grassVariation: 12,
    path: "#3a3535",
    shadow: "rgba(255, 100, 50, 0.15)",
    ambient: 0.6,
    treeColor: "#2a4a2a",
    treeShadow: "rgba(255, 80, 30, 0.4)",
    water: "#2a3a5a",
    waterHighlight: "rgba(255, 100, 50, 0.2)",
  },
  night: {
    sky: "#050510",
    grass: "#0a1a15",
    grassVariation: 5,
    path: "#1a1a1a",
    shadow: "rgba(100, 150, 255, 0.05)",
    ambient: 0.3,
    treeColor: "#0a2a1a",
    treeShadow: "rgba(50, 100, 200, 0.2)",
    water: "#0a1a3a",
    waterHighlight: "rgba(100, 150, 255, 0.1)",
  },
}

const generateEnvironment = (
  gridSize: number,
  officialPath: { x: number; y: number }[],
  shortcutPath: { x: number; y: number }[],
  start: { x: number; y: number },
  goal: { x: number; y: number },
  seed: number,
): EnvironmentTile[] => {
  const tiles: EnvironmentTile[] = []
  const random = (x: number, y: number) => {
    const value = Math.sin(x * 12.9898 + y * 78.233 + seed * 43.141) * 43758.5453
    return value - Math.floor(value)
  }

  const isOccupied = (x: number, y: number) => {
    return (
      officialPath.some((p) => p.x === x && p.y === y) ||
      shortcutPath.some((p) => p.x === x && p.y === y) ||
      (start.x === x && start.y === y) ||
      (goal.x === x && goal.y === y) ||
      tiles.some((t) => t.x === x && t.y === y)
    )
  }

  // Add a pond
  const pondCenterX = Math.floor(random(seed, 100) * 6) + 7
  const pondCenterY = Math.floor(random(seed, 101) * 4) + 13
  for (let dx = -2; dx <= 2; dx++) {
    for (let dy = -1; dy <= 1; dy++) {
      const px = pondCenterX + dx
      const py = pondCenterY + dy
      if (px >= 0 && px < gridSize && py >= 0 && py < gridSize && !isOccupied(px, py)) {
        if (Math.abs(dx) < 2 || Math.abs(dy) < 1) {
          tiles.push({ x: px, y: py, type: "water" })
        }
      }
    }
  }

  // Add a small creek/stream
  const creekStartY = Math.floor(random(seed, 200) * 5) + 2
  let creekX = Math.floor(random(seed, 201) * 3) + 14
  for (let i = 0; i < 6; i++) {
    const cy = creekStartY + i
    if (cy < gridSize && !isOccupied(creekX, cy)) {
      tiles.push({ x: creekX, y: cy, type: "water" })
    }
    if (random(seed + i, 202) > 0.6) {
      creekX += random(seed + i, 203) > 0.5 ? 1 : -1
      creekX = Math.max(12, Math.min(18, creekX))
    }
  }

  // Add walking trails
  const trailPaths = [
    { startX: 1, startY: 3, length: 8, direction: "horizontal" },
    { startX: 3, startY: 16, length: 6, direction: "horizontal" },
    { startX: 18, startY: 2, length: 5, direction: "vertical" },
  ]

  trailPaths.forEach((trail, idx) => {
    let x = trail.startX
    let y = trail.startY
    for (let i = 0; i < trail.length; i++) {
      if (x >= 0 && x < gridSize && y >= 0 && y < gridSize && !isOccupied(x, y)) {
        tiles.push({ x, y, type: "trail" })
      }
      if (trail.direction === "horizontal") {
        x++
        if (random(seed + idx + i, 300) > 0.7) {
          y += random(seed + idx + i, 301) > 0.5 ? 1 : -1
          y = Math.max(1, Math.min(gridSize - 2, y))
        }
      } else {
        y++
        if (random(seed + idx + i, 302) > 0.7) {
          x += random(seed + idx + i, 303) > 0.5 ? 1 : -1
          x = Math.max(1, Math.min(gridSize - 2, x))
        }
      }
    }
  })

  // Add trees
  for (let attempt = 0; attempt < 35; attempt++) {
    const tx = Math.floor(random(attempt + 50, 0) * gridSize)
    const ty = Math.floor(random(attempt + 50, 1) * gridSize)

    if (!isOccupied(tx, ty) && random(attempt + 50, 2) > 0.45) {
      tiles.push({ x: tx, y: ty, type: "tree" })
    }
  }

  return tiles
}

export const GridCanvas = memo(function GridCanvas({ gridSize, start, goal, officialPath, shortcutPath, chosenPath }: GridCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [animationProgress, setAnimationProgress] = useState(0)
  const [heatmap, setHeatmap] = useState<Map<string, number>>(new Map())
  const [trails, setTrails] = useState<TrailPoint[]>([])
  const [footsteps, setFootsteps] = useState<Footstep[]>([])
  const [canvasSize, setCanvasSize] = useState<{ width: number; height: number } | null>(null)
  const [isClient, setIsClient] = useState(false)

  // Initialize random values only on client to avoid hydration mismatch
  const [envSeed, setEnvSeed] = useState(42)
  const [parkName, setParkName] = useState(PARK_NAMES[0])
  const [simulationTime, setSimulationTime] = useState(12)
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>("noon")

  // Set random values after hydration
  useEffect(() => {
    setIsClient(true)
    setEnvSeed(Math.random() * 10000)
    setParkName(PARK_NAMES[Math.floor(Math.random() * PARK_NAMES.length)])

    const times = [6, 12, 18, 22]
    const initialTime = times[Math.floor(Math.random() * times.length)]
    setSimulationTime(initialTime)

    if (initialTime >= 5 && initialTime < 10) setTimeOfDay("morning")
    else if (initialTime >= 10 && initialTime < 17) setTimeOfDay("noon")
    else if (initialTime >= 17 && initialTime < 21) setTimeOfDay("evening")
    else setTimeOfDay("night")
  }, [])

  const environment = useMemo(
    () => generateEnvironment(gridSize, officialPath, shortcutPath, start, goal, envSeed),
    [gridSize, officialPath, shortcutPath, start, goal, envSeed],
  )

  const updateSize = useCallback(() => {
    if (containerRef.current) {
      const containerWidth = containerRef.current.clientWidth
      const viewportHeight = window.innerHeight
      const maxWidth = containerWidth - 32
      const maxHeight = viewportHeight - 300
      const maxSize = Math.min(maxWidth, maxHeight, 550)
      setCanvasSize({ width: maxSize, height: maxSize })
    }
  }, [])

  useEffect(() => {
    updateSize()
    window.addEventListener("resize", updateSize)
    return () => window.removeEventListener("resize", updateSize)
  }, [updateSize])

  useEffect(() => {
    const interval = setInterval(() => {
      setSimulationTime((prev) => {
        const newTime = (prev + 24 / (4 * 60)) % 24

        if (newTime >= 5 && newTime < 10) {
          setTimeOfDay("morning")
        } else if (newTime >= 10 && newTime < 17) {
          setTimeOfDay("noon")
        } else if (newTime >= 17 && newTime < 21) {
          setTimeOfDay("evening")
        } else {
          setTimeOfDay("night")
        }

        return newTime
      })
    }, 1000)

    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    if (!chosenPath) return

    setAnimationProgress(0)
    const duration = 1500
    const startTime = Date.now()

    setTrails([])
    setFootsteps([])
    let stepIndex = 0
    let isLeftFoot = true

    const animate = () => {
      const elapsed = Date.now() - startTime
      const progress = Math.min(elapsed / duration, 1)
      setAnimationProgress(progress)

      const visibleSteps = Math.floor(chosenPath.length * progress)
      if (visibleSteps > stepIndex && visibleSteps <= chosenPath.length) {
        const currentPos = chosenPath[visibleSteps - 1]
        const prevPos = visibleSteps > 1 ? chosenPath[visibleSteps - 2] : currentPos

        const angle = Math.atan2(currentPos.y - prevPos.y, currentPos.x - prevPos.x)

        setTrails((prev) => [...prev, { x: currentPos.x, y: currentPos.y, timestamp: Date.now() }])

        setFootsteps((prev) => [
          ...prev,
          {
            x: currentPos.x,
            y: currentPos.y,
            angle: angle,
            timestamp: Date.now(),
            isLeft: isLeftFoot,
          },
        ])
        isLeftFoot = !isLeftFoot
        stepIndex = visibleSteps
      }

      if (progress < 1) {
        requestAnimationFrame(animate)
      } else {
        chosenPath.forEach((pos) => {
          const key = `${pos.x},${pos.y}`
          setHeatmap((prev) => {
            const newMap = new Map(prev)
            newMap.set(key, (newMap.get(key) || 0) + 1)
            return newMap
          })
        })
      }
    }

    requestAnimationFrame(animate)
  }, [chosenPath])

  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now()
      setTrails((prev) => prev.filter((t) => now - t.timestamp < 2000))
      setFootsteps((prev) => prev.filter((f) => now - f.timestamp < 4000))
    }, 100)

    return () => clearInterval(interval)
  }, [])

  const formatTime = (hours: number) => {
    const h = Math.floor(hours)
    const m = Math.floor((hours % 1) * 60)
    return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}`
  }

  return (
    <PixelPanel title={parkName} ref={containerRef}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Crosshair className="w-3 h-3" style={{ color: "#4a7c23" }} />
          <span className="hud-coords">
            {gridSize}×{gridSize}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5">
            <Clock className="w-3 h-3" style={{ color: "#666666" }} />
            <span className="hud-coords">{formatTime(simulationTime)}</span>
          </div>
          <PixelBadge
            value={timeOfDay.toUpperCase()}
            size="sm"
            variant={
              timeOfDay === "morning"
                ? "warning"
                : timeOfDay === "noon"
                  ? "success"
                  : timeOfDay === "evening"
                    ? "warning"
                    : "default"
            }
          />
        </div>
      </div>

      <PixelDivider variant="dashed" spacing="sm" />

      {/* Grid container with stable sizing */}
      <div
        className="relative mx-auto mt-3"
        style={{
          width: canvasSize?.width ?? "100%",
          height: canvasSize?.height ?? 400,
          maxWidth: 550,
          aspectRatio: canvasSize ? undefined : "1 / 1",
        }}
      >
        {/* Loading placeholder while calculating size */}
        {!canvasSize && (
          <div
            className="absolute inset-0 flex items-center justify-center"
            style={{ background: "#0d0d0d", border: "3px solid #1a1a1a" }}
          >
            <span style={{ color: "#444", fontFamily: "monospace", fontSize: "10px" }}>
              INITIALIZING...
            </span>
          </div>
        )}

        {canvasSize && (
          <>
        <div
          className="absolute inset-0"
          style={{
            border: "3px solid #0a0a0a",
            borderTopColor: "#3a3a3a",
            borderLeftColor: "#3a3a3a",
            boxShadow: "inset 2px 2px 0 #1a1a1a, inset -2px -2px 0 #0a0a0a, 4px 4px 0 rgba(0,0,0,0.4)",
          }}
        />

        <div
          className="absolute top-2 right-2 z-20"
          style={{
            background: "#0d0d0d",
            border: "2px solid #0a0a0a",
            borderTopColor: "#2a2a2a",
            borderLeftColor: "#2a2a2a",
            padding: "4px",
          }}
        >
          <Navigation className="w-4 h-4" style={{ color: "#4a7c23" }} />
        </div>

        <div
          className="relative overflow-hidden"
          style={{
            width: canvasSize.width,
            height: canvasSize.height,
            display: "grid",
            gridTemplateColumns: `repeat(${gridSize}, 1fr)`,
            gridTemplateRows: `repeat(${gridSize}, 1fr)`,
            imageRendering: "pixelated",
          }}
        >
          {Array.from({ length: gridSize }).map((_, y) =>
            Array.from({ length: gridSize }).map((_, x) => {
              const isStart = start.x === x && start.y === y
              const isGoal = goal.x === x && goal.y === y
              const isPath = officialPath.some((p) => p.x === x && p.y === y)
              const envTile = environment.find((e) => e.x === x && e.y === y)
              const heatKey = `${x},${y}`
              const heatValue = heatmap.get(heatKey) || 0

              let tileType: "grass" | "path" | "tree" | "water" | "trail" | "start" | "goal" = "grass"
              if (isStart) tileType = "start"
              else if (isGoal) tileType = "goal"
              else if (isPath) tileType = "path"
              else if (envTile) tileType = envTile.type

              return (
                <div key={`${x}-${y}`} className="relative w-full h-full">
                  <MinimapTile type={tileType} x={x} y={y} heatValue={heatValue} timeOfDay={timeOfDay} />
                </div>
              )
            }),
          )}

          {chosenPath && chosenPath.length > 0 && (
            <svg
              className="absolute inset-0 pointer-events-none"
              style={{ width: "100%", height: "100%" }}
              viewBox={`0 0 ${canvasSize.width} ${canvasSize.height}`}
            >
              <defs>
                <filter id="path-glow">
                  <feGaussianBlur stdDeviation="3" result="coloredBlur" />
                  <feMerge>
                    <feMergeNode in="coloredBlur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              <path
                d={chosenPath
                  .slice(0, Math.floor(chosenPath.length * animationProgress))
                  .map(({ x, y }, i) => {
                    const cellSize = canvasSize.width / gridSize
                    const cx = x * cellSize + cellSize / 2
                    const cy = y * cellSize + cellSize / 2
                    return `${i === 0 ? "M" : "L"} ${cx} ${cy}`
                  })
                  .join(" ")}
                stroke="#8fb340"
                strokeWidth="3"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                filter="url(#path-glow)"
              />
            </svg>
          )}

          {footsteps.map((footstep, idx) => {
            const age = Date.now() - footstep.timestamp
            const maxAge = 4000
            const opacity = Math.max(0, 1 - age / maxAge)
            const cellSize = canvasSize.width / gridSize

            if (opacity === 0) return null

            return (
              <div
                key={`footstep-${idx}`}
                className="absolute pointer-events-none"
                style={{
                  left: footstep.x * cellSize + cellSize / 2,
                  top: footstep.y * cellSize + cellSize / 2,
                  width: "8px",
                  height: "12px",
                  transform: `translate(-50%, -50%) rotate(${footstep.angle + Math.PI / 2}rad) translateX(${footstep.isLeft ? -2 : 2}px)`,
                  opacity,
                }}
              >
                <div className="w-full h-full bg-amber-900/40 rounded-full" />
              </div>
            )
          })}
        </div>

        <div
          className="absolute top-3 left-3"
          style={{
            background: "#3a2a1a",
            border: "2px solid #2a1a0a",
            borderTopColor: "#5a4a3a",
            borderLeftColor: "#5a4a3a",
            padding: "4px 8px",
            boxShadow: "2px 2px 0 rgba(0,0,0,0.4)",
          }}
        >
          <div
            style={{
              fontSize: "7px",
              color: "#d4c4a4",
              fontFamily: "monospace",
              textTransform: "uppercase",
              letterSpacing: "0.1em",
              textAlign: "center",
              lineHeight: 1.3,
            }}
          >
            {parkName.split(" ").map((word, i) => (
              <div key={i}>{word}</div>
            ))}
          </div>
        </div>
          </>
        )}
      </div>

      <div className="mt-3">
        <PixelLegend />
      </div>
    </PixelPanel>
  )
})
