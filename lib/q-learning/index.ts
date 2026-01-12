// Types
export type {
  DeltaTLevel,
  QState,
  QAction,
  StateActionKey,
  QTable,
  QLearningParams,
  RewardBreakdown,
  QEpisodeResult,
  TrainingStatistics,
  AgentMode,
  QValueDisplay,
  TrainingSpeed,
} from "./types"

export { Q_ACTIONS, DEFAULT_Q_PARAMS, TRAINING_SPEEDS } from "./types"

// State discretizer
export {
  discretizeDeltaT,
  agentStateToQState,
  stateActionToKey,
  keyToStateAction,
  ALL_DELTA_T_LEVELS,
  ALL_NORM_LEVELS,
  ALL_SAFETY_LEVELS,
  enumerateAllStates,
  sampleRandomState,
  deltaTLevelToValue,
  formatState,
} from "./state-discretizer"

// Reward function
export { calculateReward, getRewardDescription } from "./reward"

// Q-Agent
export { QAgent } from "./q-agent"

// Training utilities
export {
  runTrainingEpisode,
  createInitialStatistics,
  updateStatistics,
  runBatchTraining,
  calculateMovingAverage,
  createQAgent,
} from "./training"
