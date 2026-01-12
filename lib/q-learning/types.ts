import type { Point, NormLevel, SafetyLevel } from "@/types"

// Discrete state representation
export type DeltaTLevel = "small" | "medium" | "large"

// Q-Learning discrete state (3 x 3 x 3 x 2 = 54 states)
export interface QState {
  deltaTLevel: DeltaTLevel
  normLevel: NormLevel
  safetyLevel: SafetyLevel
  lastTookShortcut: boolean
}

// Action space
export type QAction = "take_shortcut" | "take_official"
export const Q_ACTIONS: QAction[] = ["take_shortcut", "take_official"]

// State-action key for Q-table lookup
export type StateActionKey = string

// Q-Table structure
export interface QTable {
  values: Map<StateActionKey, number>
  visitCounts: Map<StateActionKey, number>
}

// Learning hyperparameters
export interface QLearningParams {
  alpha: number // Learning rate (0.0 - 1.0)
  gamma: number // Discount factor (0.0 - 1.0)
  epsilon: number // Exploration rate (0.0 - 1.0)
  epsilonDecay: number // Decay rate per episode
  minEpsilon: number // Minimum exploration rate
}

// Default hyperparameters
export const DEFAULT_Q_PARAMS: QLearningParams = {
  alpha: 0.1,
  gamma: 0.95,
  epsilon: 0.3,
  epsilonDecay: 0.995,
  minEpsilon: 0.01,
}

// Reward components for interpretability
export interface RewardBreakdown {
  timeReward: number
  normPenalty: number
  safetyPenalty: number
  goalBonus: number
  total: number
}

// Single training episode result
export interface QEpisodeResult {
  episode: number
  state: QState
  action: QAction
  reward: number
  rewardBreakdown: RewardBreakdown
  nextState: QState
  qValueBefore: number
  qValueAfter: number
  explorationUsed: boolean
  shortcutTaken: boolean
  path: Point[]
}

// Training session statistics
export interface TrainingStatistics {
  episodesCompleted: number
  totalReward: number
  averageReward: number
  shortcutRate: number
  currentEpsilon: number
  rewardHistory: number[]
  shortcutRateHistory: number[]
  qValueConvergence: number[]
}

// Agent mode types
export type AgentMode = "utility" | "q-learning" | "comparison"

// Q-Value display for heatmap
export interface QValueDisplay {
  state: QState
  shortcutValue: number
  officialValue: number
  preferredAction: QAction
  confidence: number
  visitCount: number
}

// Training speed options
export type TrainingSpeed = "slow" | "medium" | "fast" | "instant"

export const TRAINING_SPEEDS: Record<TrainingSpeed, number> = {
  slow: 500,
  medium: 100,
  fast: 20,
  instant: 0,
}
