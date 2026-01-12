// Agent Psychology Types
export type NormLevel = "none" | "soft" | "strict"
export type SafetyLevel = "safe" | "some_risk" | "dangerous"

export interface AgentState {
  kappa: number
  eta: number
  rho: number
  habitStrength: number
  deltaT: number
  normLevel: NormLevel
  safetyLevel: SafetyLevel
  noisyPerception: boolean
  lastTookShortcut: boolean
}

export interface EpisodeResult {
  shortcutTaken: boolean
  shortcutProbability: number
  perceivedDeltaT: number
  actualDeltaT: number
  normWeight: number
  safetyWeight: number
  habitBoost: number
  decisionDrive: number
  path: Point[]
}

// Grid Types
export interface Point {
  x: number
  y: number
}

export type TileType = "grass" | "path" | "tree" | "water" | "trail"
export type TimeOfDay = "morning" | "noon" | "evening" | "night"

export interface EnvironmentTile {
  x: number
  y: number
  type: TileType
}

// Statistics Types
export interface SimulationStatistics {
  shortcutRate: number
  totalEpisodes: number
}
