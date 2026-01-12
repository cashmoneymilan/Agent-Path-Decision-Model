import type { QState, QAction, QTable, QLearningParams, QValueDisplay } from "./types"
import { Q_ACTIONS, DEFAULT_Q_PARAMS } from "./types"
import { stateActionToKey, enumerateAllStates } from "./state-discretizer"

// Create empty Q-table
function createEmptyQTable(): QTable {
  return {
    values: new Map(),
    visitCounts: new Map(),
  }
}

export class QAgent {
  private qTable: QTable
  private params: QLearningParams
  private episodeCount: number

  constructor(params: Partial<QLearningParams> = {}) {
    this.params = { ...DEFAULT_Q_PARAMS, ...params }
    this.qTable = createEmptyQTable()
    this.episodeCount = 0
  }

  // Get Q-value for state-action pair
  getQValue(state: QState, action: QAction): number {
    const key = stateActionToKey(state, action)
    return this.qTable.values.get(key) ?? 0
  }

  // Set Q-value for state-action pair
  private setQValue(state: QState, action: QAction, value: number): void {
    const key = stateActionToKey(state, action)
    this.qTable.values.set(key, value)
    this.qTable.visitCounts.set(key, (this.qTable.visitCounts.get(key) ?? 0) + 1)
  }

  // Epsilon-greedy action selection
  selectAction(state: QState): { action: QAction; explored: boolean } {
    if (Math.random() < this.params.epsilon) {
      // Explore: random action
      const action = Q_ACTIONS[Math.floor(Math.random() * Q_ACTIONS.length)]
      return { action, explored: true }
    } else {
      // Exploit: best known action
      const action = this.getBestAction(state)
      return { action, explored: false }
    }
  }

  // Get greedy (exploitation only) action
  getBestAction(state: QState): QAction {
    const shortcutQ = this.getQValue(state, "take_shortcut")
    const officialQ = this.getQValue(state, "take_official")
    return shortcutQ >= officialQ ? "take_shortcut" : "take_official"
  }

  // Perform Q-learning update
  update(
    state: QState,
    action: QAction,
    reward: number,
    nextState: QState
  ): { tdError: number; newQValue: number } {
    const currentQ = this.getQValue(state, action)

    // Find max Q-value for next state
    const maxNextQ = Math.max(
      this.getQValue(nextState, "take_shortcut"),
      this.getQValue(nextState, "take_official")
    )

    // TD target and error
    const tdTarget = reward + this.params.gamma * maxNextQ
    const tdError = tdTarget - currentQ

    // Update Q-value
    const newQValue = currentQ + this.params.alpha * tdError
    this.setQValue(state, action, newQValue)

    this.episodeCount++
    return { tdError, newQValue }
  }

  // Decay epsilon after each episode
  decayEpsilon(): void {
    this.params.epsilon = Math.max(this.params.minEpsilon, this.params.epsilon * this.params.epsilonDecay)
  }

  // Get current epsilon
  getEpsilon(): number {
    return this.params.epsilon
  }

  // Get episode count
  getEpisodeCount(): number {
    return this.episodeCount
  }

  // Get current parameters
  getParams(): QLearningParams {
    return { ...this.params }
  }

  // Update parameters (e.g., from UI)
  setParams(params: Partial<QLearningParams>): void {
    this.params = { ...this.params, ...params }
  }

  // Reset agent to initial state
  reset(params?: Partial<QLearningParams>): void {
    this.qTable = createEmptyQTable()
    this.params = { ...DEFAULT_Q_PARAMS, ...params }
    this.episodeCount = 0
  }

  // Get visit count for state-action pair
  getVisitCount(state: QState, action: QAction): number {
    const key = stateActionToKey(state, action)
    return this.qTable.visitCounts.get(key) ?? 0
  }

  // Export Q-table for visualization
  exportQValues(): QValueDisplay[] {
    const displays: QValueDisplay[] = []

    for (const state of enumerateAllStates()) {
      const shortcutValue = this.getQValue(state, "take_shortcut")
      const officialValue = this.getQValue(state, "take_official")
      const preferredAction = shortcutValue >= officialValue ? "take_shortcut" : "take_official"
      const confidence = Math.abs(shortcutValue - officialValue)
      const visitCount =
        this.getVisitCount(state, "take_shortcut") + this.getVisitCount(state, "take_official")

      displays.push({
        state,
        shortcutValue,
        officialValue,
        preferredAction,
        confidence,
        visitCount,
      })
    }

    return displays
  }

  // Get Q-table size
  getTableSize(): number {
    return this.qTable.values.size
  }

  // Serialize for storage
  serialize(): string {
    return JSON.stringify({
      values: Array.from(this.qTable.values.entries()),
      visitCounts: Array.from(this.qTable.visitCounts.entries()),
      params: this.params,
      episodeCount: this.episodeCount,
    })
  }

  // Deserialize from storage
  static deserialize(data: string): QAgent {
    const parsed = JSON.parse(data)
    const agent = new QAgent(parsed.params)
    agent.qTable = {
      values: new Map(parsed.values),
      visitCounts: new Map(parsed.visitCounts),
    }
    agent.episodeCount = parsed.episodeCount
    return agent
  }
}
