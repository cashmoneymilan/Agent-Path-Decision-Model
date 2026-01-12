import type { Point } from "@/types"

// Grid configuration
export const GRID_SIZE = 20
export const START: Point = { x: 2, y: 10 }
export const GOAL: Point = { x: 17, y: 10 }

// Official path: L-shaped route (24 steps)
export const OFFICIAL_PATH: Point[] = [
  { x: 2, y: 10 },
  { x: 2, y: 9 },
  { x: 2, y: 8 },
  { x: 2, y: 7 },
  { x: 2, y: 6 },
  { x: 3, y: 6 },
  { x: 4, y: 6 },
  { x: 5, y: 6 },
  { x: 6, y: 6 },
  { x: 7, y: 6 },
  { x: 8, y: 6 },
  { x: 9, y: 6 },
  { x: 10, y: 6 },
  { x: 11, y: 6 },
  { x: 12, y: 6 },
  { x: 13, y: 6 },
  { x: 14, y: 6 },
  { x: 15, y: 6 },
  { x: 16, y: 6 },
  { x: 17, y: 6 },
  { x: 17, y: 7 },
  { x: 17, y: 8 },
  { x: 17, y: 9 },
  { x: 17, y: 10 },
]

// Default agent state
export const DEFAULT_AGENT_STATE = {
  kappa: 0.5,
  eta: 0.3,
  rho: 0.2,
  habitStrength: 0.4,
  deltaT: 5,
  normLevel: "soft" as const,
  safetyLevel: "safe" as const,
  noisyPerception: true,
  lastTookShortcut: false,
}
