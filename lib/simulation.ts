import type { AgentState, EpisodeResult, NormLevel, SafetyLevel, Point } from "@/types"
import { OFFICIAL_PATH } from "./constants"

/**
 * Generate a shortcut path based on a seed for reproducibility
 */
export function generateShortcutPath(seed: number): Point[] {
  const random = (offset: number) => {
    const value = Math.sin(seed * 12.9898 + offset * 78.233) * 43758.5453
    return value - Math.floor(value)
  }

  const midY = Math.floor(random(1) * 3) + 8
  const curvePoint = Math.floor(random(2) * 4) + 7

  const path: Point[] = [{ x: 2, y: 10 }]

  for (let x = 3; x <= curvePoint; x++) {
    const y = 10 + (random(x) > 0.7 ? (random(x + 10) > 0.5 ? -1 : 0) : 0)
    path.push({ x, y: Math.max(midY - 1, Math.min(11, y)) })
  }

  for (let x = curvePoint + 1; x <= 13; x++) {
    path.push({ x, y: midY })
  }

  for (let x = 14; x <= 17; x++) {
    const y = midY + Math.round((10 - midY) * ((x - 13) / 4))
    path.push({ x, y })
  }

  return path
}

/**
 * Convert norm level to numeric weight
 */
export function normToValue(level: NormLevel): number {
  switch (level) {
    case "none":
      return 0
    case "soft":
      return 0.3
    case "strict":
      return 1.0
  }
}

/**
 * Convert safety level to numeric weight
 */
export function safetyToValue(level: SafetyLevel): number {
  switch (level) {
    case "safe":
      return 0
    case "some_risk":
      return 0.4
    case "dangerous":
      return 1.0
  }
}

/**
 * Add Gaussian-like noise to a value
 */
export function addNoise(value: number, scale = 0.2): number {
  return value + (Math.random() - 0.5) * scale * 2
}

/**
 * Sigmoid activation function for probability conversion
 */
export function sigmoid(x: number): number {
  return 1 / (1 + Math.exp(-x))
}

/**
 * Run a single simulation episode
 * Returns the result including which path was taken and the probability breakdown
 */
export function runEpisode(agent: AgentState, shortcutPath: Point[]): EpisodeResult {
  // Calculate perceived values (with optional noise)
  const perceivedDeltaT = agent.noisyPerception
    ? Math.max(0, addNoise(agent.deltaT, 2))
    : agent.deltaT

  const perceivedNorm = agent.noisyPerception
    ? Math.max(0, Math.min(1, normToValue(agent.normLevel) * (Math.random() > 0.3 ? 1 : 0.5)))
    : normToValue(agent.normLevel)

  const perceivedSafety = agent.noisyPerception
    ? Math.max(0, Math.min(1, safetyToValue(agent.safetyLevel) * (Math.random() > 0.3 ? 1 : 0.5)))
    : safetyToValue(agent.safetyLevel)

  // Calculate utility components
  const timeWeight = agent.kappa * perceivedDeltaT
  const normWeight = agent.eta * perceivedNorm
  const safetyWeight = agent.rho * perceivedSafety
  const habitBoost = agent.lastTookShortcut ? agent.habitStrength : 0

  // Decision model: utility = time_gain - norm_cost - safety_cost + habit_bonus
  const utility = timeWeight - normWeight - safetyWeight + habitBoost
  const probability = sigmoid(utility * 2)

  // Stochastic decision based on probability
  const shortcutTaken = Math.random() < probability
  const actualDeltaT = OFFICIAL_PATH.length - shortcutPath.length

  return {
    shortcutTaken,
    shortcutProbability: probability,
    perceivedDeltaT,
    actualDeltaT,
    normWeight,
    safetyWeight,
    habitBoost,
    decisionDrive: utility,
    path: shortcutTaken ? shortcutPath : OFFICIAL_PATH,
  }
}
