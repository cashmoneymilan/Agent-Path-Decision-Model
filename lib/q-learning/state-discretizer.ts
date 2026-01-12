import type { AgentState, NormLevel, SafetyLevel } from "@/types"
import type { QState, DeltaTLevel, QAction, StateActionKey } from "./types"

// Discretize continuous deltaT value into levels
export function discretizeDeltaT(deltaT: number): DeltaTLevel {
  if (deltaT <= 3) return "small"
  if (deltaT <= 6) return "medium"
  return "large"
}

// Convert full AgentState to discrete QState
export function agentStateToQState(agentState: AgentState): QState {
  return {
    deltaTLevel: discretizeDeltaT(agentState.deltaT),
    normLevel: agentState.normLevel,
    safetyLevel: agentState.safetyLevel,
    lastTookShortcut: agentState.lastTookShortcut,
  }
}

// Generate state-action key for Q-table lookup
export function stateActionToKey(state: QState, action: QAction): StateActionKey {
  return `${state.deltaTLevel}|${state.normLevel}|${state.safetyLevel}|${state.lastTookShortcut}|${action}`
}

// Parse state-action key back to components
export function keyToStateAction(key: StateActionKey): { state: QState; action: QAction } {
  const [deltaT, norm, safety, lastShortcut, action] = key.split("|")
  return {
    state: {
      deltaTLevel: deltaT as DeltaTLevel,
      normLevel: norm as NormLevel,
      safetyLevel: safety as SafetyLevel,
      lastTookShortcut: lastShortcut === "true",
    },
    action: action as QAction,
  }
}

// State space enumeration constants
export const ALL_DELTA_T_LEVELS: DeltaTLevel[] = ["small", "medium", "large"]
export const ALL_NORM_LEVELS: NormLevel[] = ["none", "soft", "strict"]
export const ALL_SAFETY_LEVELS: SafetyLevel[] = ["safe", "some_risk", "dangerous"]

// Generate all possible states
export function* enumerateAllStates(): Generator<QState> {
  for (const deltaTLevel of ALL_DELTA_T_LEVELS) {
    for (const normLevel of ALL_NORM_LEVELS) {
      for (const safetyLevel of ALL_SAFETY_LEVELS) {
        for (const lastTookShortcut of [false, true]) {
          yield { deltaTLevel, normLevel, safetyLevel, lastTookShortcut }
        }
      }
    }
  }
}

// Sample a random state for training diversity
export function sampleRandomState(): QState {
  return {
    deltaTLevel: ALL_DELTA_T_LEVELS[Math.floor(Math.random() * 3)],
    normLevel: ALL_NORM_LEVELS[Math.floor(Math.random() * 3)],
    safetyLevel: ALL_SAFETY_LEVELS[Math.floor(Math.random() * 3)],
    lastTookShortcut: Math.random() < 0.5,
  }
}

// Convert DeltaTLevel to numeric value for reward calculation
export function deltaTLevelToValue(level: DeltaTLevel): number {
  switch (level) {
    case "small":
      return 2
    case "medium":
      return 5
    case "large":
      return 8
  }
}

// Format state for display
export function formatState(state: QState): string {
  return `ΔT:${state.deltaTLevel} | Norm:${state.normLevel} | Safety:${state.safetyLevel} | Last:${state.lastTookShortcut ? "shortcut" : "official"}`
}
