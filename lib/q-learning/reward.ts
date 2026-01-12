import type { QState, QAction, RewardBreakdown } from "./types"
import { deltaTLevelToValue } from "./state-discretizer"

// Reward scaling constants
const REWARD_CONSTANTS = {
  TIME_MULTIPLIER: 1.0,
  NORM_PENALTY_SOFT: -0.5,
  NORM_PENALTY_STRICT: -2.0,
  SAFETY_PENALTY_SOME: -0.3,
  SAFETY_PENALTY_DANGEROUS: -1.5,
  GOAL_BONUS: 1.0,
}

/**
 * Calculate reward for taking an action in a given state
 *
 * Design:
 * - TIME REWARD: Only for shortcuts, scaled by time savings
 * - NORM PENALTY: Only for shortcuts, graduated by strictness
 * - SAFETY PENALTY: Only for shortcuts, graduated by danger
 * - GOAL BONUS: Always positive (baseline signal)
 *
 * Expected ranges:
 * - Shortcut: [-0.5 to +9.0]
 * - Official: [+1.0]
 */
export function calculateReward(state: QState, action: QAction): RewardBreakdown {
  const deltaTValue = deltaTLevelToValue(state.deltaTLevel)

  let timeReward = 0
  let normPenalty = 0
  let safetyPenalty = 0
  const goalBonus = REWARD_CONSTANTS.GOAL_BONUS

  if (action === "take_shortcut") {
    // Time reward: proportional to time saved
    timeReward = deltaTValue * REWARD_CONSTANTS.TIME_MULTIPLIER

    // Norm penalty: based on norm level
    switch (state.normLevel) {
      case "none":
        normPenalty = 0
        break
      case "soft":
        normPenalty = REWARD_CONSTANTS.NORM_PENALTY_SOFT
        break
      case "strict":
        normPenalty = REWARD_CONSTANTS.NORM_PENALTY_STRICT
        break
    }

    // Safety penalty: based on safety level
    switch (state.safetyLevel) {
      case "safe":
        safetyPenalty = 0
        break
      case "some_risk":
        safetyPenalty = REWARD_CONSTANTS.SAFETY_PENALTY_SOME
        break
      case "dangerous":
        safetyPenalty = REWARD_CONSTANTS.SAFETY_PENALTY_DANGEROUS
        break
    }
  }

  const total = timeReward + normPenalty + safetyPenalty + goalBonus

  return {
    timeReward,
    normPenalty,
    safetyPenalty,
    goalBonus,
    total,
  }
}

// Get reward range description for a state
export function getRewardDescription(state: QState): { shortcut: number; official: number } {
  const shortcutReward = calculateReward(state, "take_shortcut")
  const officialReward = calculateReward(state, "take_official")
  return {
    shortcut: shortcutReward.total,
    official: officialReward.total,
  }
}
