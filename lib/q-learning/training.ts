import type { Point } from "@/types"
import type { QState, QEpisodeResult, TrainingStatistics, QLearningParams } from "./types"
import { QAgent } from "./q-agent"
import { sampleRandomState } from "./state-discretizer"
import { calculateReward } from "./reward"
import { OFFICIAL_PATH } from "@/lib/constants"

// Run a single training episode
export function runTrainingEpisode(
  agent: QAgent,
  shortcutPath: Point[],
  currentState?: QState
): QEpisodeResult {
  // Use provided state or sample randomly for training diversity
  const state = currentState ?? sampleRandomState()

  // Select action (epsilon-greedy)
  const { action, explored } = agent.selectAction(state)

  // Calculate reward
  const rewardBreakdown = calculateReward(state, action)

  // Determine next state (sample randomly, but preserve shortcut choice)
  const nextState = sampleRandomState()
  nextState.lastTookShortcut = action === "take_shortcut"

  // Get Q-value before update
  const qValueBefore = agent.getQValue(state, action)

  // Perform Q-learning update
  const { newQValue } = agent.update(state, action, rewardBreakdown.total, nextState)

  // Decay exploration rate
  agent.decayEpsilon()

  // Determine path taken
  const shortcutTaken = action === "take_shortcut"
  const path = shortcutTaken ? shortcutPath : OFFICIAL_PATH

  return {
    episode: agent.getEpisodeCount(),
    state,
    action,
    reward: rewardBreakdown.total,
    rewardBreakdown,
    nextState,
    qValueBefore,
    qValueAfter: newQValue,
    explorationUsed: explored,
    shortcutTaken,
    path,
  }
}

// Create initial training statistics
export function createInitialStatistics(): TrainingStatistics {
  return {
    episodesCompleted: 0,
    totalReward: 0,
    averageReward: 0,
    shortcutRate: 0,
    currentEpsilon: 0.3,
    rewardHistory: [],
    shortcutRateHistory: [],
    qValueConvergence: [],
  }
}

// Update statistics after an episode
export function updateStatistics(
  stats: TrainingStatistics,
  result: QEpisodeResult,
  epsilon: number
): TrainingStatistics {
  const newEpisodesCompleted = stats.episodesCompleted + 1
  const newTotalReward = stats.totalReward + result.reward
  const newRewardHistory = [...stats.rewardHistory, result.reward]

  // Calculate running shortcut rate
  const shortcutCount = stats.shortcutRateHistory.length > 0
    ? stats.shortcutRateHistory[stats.shortcutRateHistory.length - 1] * stats.episodesCompleted / 100
    : 0
  const newShortcutCount = shortcutCount + (result.shortcutTaken ? 1 : 0)
  const newShortcutRate = (newShortcutCount / newEpisodesCompleted) * 100

  // Track Q-value convergence (TD error magnitude)
  const tdError = Math.abs(result.qValueAfter - result.qValueBefore)
  const newQValueConvergence = [...stats.qValueConvergence, tdError]

  return {
    episodesCompleted: newEpisodesCompleted,
    totalReward: newTotalReward,
    averageReward: newTotalReward / newEpisodesCompleted,
    shortcutRate: newShortcutRate,
    currentEpsilon: epsilon,
    rewardHistory: newRewardHistory,
    shortcutRateHistory: [...stats.shortcutRateHistory, newShortcutRate],
    qValueConvergence: newQValueConvergence,
  }
}

// Run multiple episodes at once (batch training)
export function runBatchTraining(
  agent: QAgent,
  shortcutPath: Point[],
  numEpisodes: number,
  initialStats: TrainingStatistics
): { stats: TrainingStatistics; lastResult: QEpisodeResult } {
  let stats = initialStats
  let lastResult: QEpisodeResult | null = null

  for (let i = 0; i < numEpisodes; i++) {
    const result = runTrainingEpisode(agent, shortcutPath)
    stats = updateStatistics(stats, result, agent.getEpsilon())
    lastResult = result
  }

  return { stats, lastResult: lastResult! }
}

// Calculate moving average for smoothed display
export function calculateMovingAverage(data: number[], windowSize: number): number[] {
  if (data.length === 0) return []

  const result: number[] = []
  for (let i = 0; i < data.length; i++) {
    const start = Math.max(0, i - windowSize + 1)
    const window = data.slice(start, i + 1)
    const avg = window.reduce((a, b) => a + b, 0) / window.length
    result.push(avg)
  }
  return result
}

// Create a new Q-agent with given parameters
export function createQAgent(params?: Partial<QLearningParams>): QAgent {
  return new QAgent(params)
}
