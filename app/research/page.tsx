"use client"

import { useState, useMemo, useEffect, useRef, useCallback } from "react"
import { GridCanvas } from "@/components/grid-canvas"
import { DecisionPanel } from "@/components/decision-panel"
import { ThermalCursor } from "@/components/thermal-cursor"
import { PixelMinimapSlider } from "@/components/pixel-minimap-slider"
import {
  PixelPanel,
  PixelButton,
  PixelBadge,
  PixelProgressBar,
  PixelDivider,
  PixelSelect,
  PixelToggle,
} from "@/components/pixel-ui"
import {
  TrainingPanel,
  LearningCurve,
  QValueHeatmap,
  AgentComparison,
} from "@/components/q-learning"
import { Footprints, Brain, GitCompare, HelpCircle } from "lucide-react"
import { HelpAccordion } from "@/components/help-accordion"

import type { AgentState, EpisodeResult, NormLevel, SafetyLevel } from "@/types"
import { GRID_SIZE, START, GOAL, OFFICIAL_PATH, DEFAULT_AGENT_STATE } from "@/lib/constants"
import { generateShortcutPath, runEpisode } from "@/lib/simulation"
import {
  QAgent,
  runTrainingEpisode,
  createInitialStatistics,
  updateStatistics,
  runBatchTraining,
  agentStateToQState,
  DEFAULT_Q_PARAMS,
  TRAINING_SPEEDS,
  type AgentMode,
  type QLearningParams,
  type TrainingStatistics,
  type QEpisodeResult,
  type TrainingSpeed,
} from "@/lib/q-learning"

export default function PathSimulation() {
  // Use deterministic seed initially to avoid hydration mismatch
  const [pathSeed, setPathSeed] = useState(42)
  const SHORTCUT_PATH = useMemo(() => generateShortcutPath(pathSeed), [pathSeed])

  // Randomize seed after hydration
  useEffect(() => {
    setPathSeed(Math.random() * 10000)
  }, [])

  // Agent mode state
  const [agentMode, setAgentMode] = useState<AgentMode>("utility")

  // Utility model state
  const [agent, setAgent] = useState<AgentState>(DEFAULT_AGENT_STATE)
  const [episodeResult, setEpisodeResult] = useState<EpisodeResult | null>(null)
  const [runningMultiple, setRunningMultiple] = useState(false)
  const [multipleEpisodes, setMultipleEpisodes] = useState(10)
  const [statistics, setStatistics] = useState<{ shortcutRate: number; totalEpisodes: number } | null>(null)
  const [isRunning, setIsRunning] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Q-learning state
  const qAgentRef = useRef<QAgent | null>(null)
  const [qParams, setQParams] = useState<QLearningParams>(DEFAULT_Q_PARAMS)
  const [qTrainingStats, setQTrainingStats] = useState<TrainingStatistics>(createInitialStatistics())
  const [qEpisodeResult, setQEpisodeResult] = useState<QEpisodeResult | null>(null)
  const [isTraining, setIsTraining] = useState(false)
  const [trainingSpeed, setTrainingSpeed] = useState<TrainingSpeed>("medium")
  const [targetEpisodes, setTargetEpisodes] = useState(500)

  // Comparison mode state
  const [compareTab, setCompareTab] = useState<"scenario" | "statistics" | "history">("scenario")
  const [comparisonStats, setComparisonStats] = useState({
    totalRuns: 0,
    agreements: 0,
    utilityShortcuts: 0,
    qLearningShortcuts: 0,
  })
  const [decisionHistory, setDecisionHistory] = useState<
    Array<{
      state: { deltaT: number; norm: string; safety: string }
      utilityDecision: boolean
      qLearningDecision: boolean
      agreed: boolean
    }>
  >([])

  // Help state
  const [showHelpAccordion, setShowHelpAccordion] = useState(false)

  // Initialize Q-agent on mount
  useEffect(() => {
    qAgentRef.current = new QAgent(qParams)
  }, [])

  // Training loop
  useEffect(() => {
    if (!isTraining || agentMode === "utility" || !qAgentRef.current) return
    if (qTrainingStats.episodesCompleted >= targetEpisodes) {
      setIsTraining(false)
      return
    }

    const speed = TRAINING_SPEEDS[trainingSpeed]

    if (speed === 0) {
      // Instant mode: run batch training
      const { stats, lastResult } = runBatchTraining(
        qAgentRef.current,
        SHORTCUT_PATH,
        Math.min(100, targetEpisodes - qTrainingStats.episodesCompleted),
        qTrainingStats
      )
      setQTrainingStats(stats)
      setQEpisodeResult(lastResult)

      if (stats.episodesCompleted >= targetEpisodes) {
        setIsTraining(false)
      }
      return
    }

    const intervalId = setInterval(() => {
      if (!qAgentRef.current) return

      const result = runTrainingEpisode(qAgentRef.current, SHORTCUT_PATH)
      setQEpisodeResult(result)

      setQTrainingStats((prev) => {
        const newStats = updateStatistics(prev, result, qAgentRef.current!.getEpsilon())
        if (newStats.episodesCompleted >= targetEpisodes) {
          setIsTraining(false)
        }
        return newStats
      })
    }, speed)

    return () => clearInterval(intervalId)
  }, [isTraining, trainingSpeed, agentMode, targetEpisodes, SHORTCUT_PATH, qTrainingStats.episodesCompleted])

  // Utility model episode execution
  const executeEpisode = useCallback(() => {
    const result = runEpisode(agent, SHORTCUT_PATH)
    setAgent((prev) => ({ ...prev, lastTookShortcut: result.shortcutTaken }))
    return result
  }, [agent, SHORTCUT_PATH])

  const handleRunEpisode = () => {
    setIsRunning(true)
    setError(null)
    try {
      const result = executeEpisode()
      setEpisodeResult(result)
      setStatistics(null)
    } catch {
      setError("Failed to run episode. Please try again.")
    } finally {
      setIsRunning(false)
    }
  }

  const handleRunMultiple = () => {
    setRunningMultiple(true)
    setError(null)
    try {
      let shortcutCount = 0

      for (let i = 0; i < multipleEpisodes; i++) {
        const result = executeEpisode()
        if (result.shortcutTaken) shortcutCount++

        if (i % 3 === 0) {
          setEpisodeResult(result)
        }
      }

      setStatistics({
        shortcutRate: (shortcutCount / multipleEpisodes) * 100,
        totalEpisodes: multipleEpisodes,
      })

      const lastResult = executeEpisode()
      setEpisodeResult(lastResult)
    } catch {
      setError("Failed to run episodes. Please try again.")
    } finally {
      setRunningMultiple(false)
    }
  }

  // Q-learning control handlers
  const handleStartTraining = () => {
    if (!qAgentRef.current) {
      qAgentRef.current = new QAgent(qParams)
    }
    setIsTraining(true)
  }

  const handlePauseTraining = () => {
    setIsTraining(false)
  }

  const handleResetTraining = () => {
    qAgentRef.current = new QAgent(qParams)
    setQTrainingStats(createInitialStatistics())
    setQEpisodeResult(null)
  }

  const handleBatchTrain = (episodes: number) => {
    if (!qAgentRef.current) {
      qAgentRef.current = new QAgent(qParams)
    }
    const { stats, lastResult } = runBatchTraining(
      qAgentRef.current,
      SHORTCUT_PATH,
      episodes,
      qTrainingStats
    )
    setQTrainingStats(stats)
    setQEpisodeResult(lastResult)
  }

  const handleParamsChange = (newParams: QLearningParams) => {
    setQParams(newParams)
    if (qAgentRef.current && !isTraining) {
      qAgentRef.current.setParams(newParams)
    }
  }

  // Get current Q-state for comparison view
  const currentQState = useMemo(() => agentStateToQState(agent), [agent])

  // Get Q-values for heatmap
  const qValues = useMemo(() => {
    return qAgentRef.current?.exportQValues() ?? []
  }, [qTrainingStats.episodesCompleted])

  // Determine which path to show on grid based on mode
  const displayPath = useMemo(() => {
    if (agentMode === "q-learning" && qEpisodeResult) {
      return qEpisodeResult.path
    }
    return episodeResult?.path
  }, [agentMode, qEpisodeResult, episodeResult])

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-foreground p-4 md:p-6 overflow-x-hidden relative">
      <ThermalCursor />
      <div className="hud-scanlines" />
      <div className="hud-grain" />

      <div className="max-w-[1800px] mx-auto relative z-10">
        <a href="/" className="inline-block font-mono mb-4 text-sm underline">← Back to the park</a>
        {/* Header with Mode Toggle */}
        <div className="mb-6 border-b border-zinc-800/50 pb-4">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div>
              <h1
                className="text-3xl md:text-4xl lg:text-5xl font-light tracking-tight mb-1"
                style={{ color: "#e5e5e5", fontFamily: "monospace", letterSpacing: "0.05em" }}
              >
                Desire Path
              </h1>
              <h2
                className="text-xl md:text-2xl lg:text-3xl font-light -mt-1"
                style={{ color: "#6b9f3a", fontFamily: "monospace", letterSpacing: "0.05em" }}
              >
                Decision Simulation
              </h2>
              <p
                className="mt-3 max-w-xl"
                style={{
                  fontSize: "10px",
                  color: "#888888",
                  fontFamily: "monospace",
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                }}
              >
                {agentMode === "utility"
                  ? "Utility-based decision model with psychological parameters"
                  : agentMode === "q-learning"
                    ? "Reinforcement learning agent learns optimal behavior"
                    : "Compare utility model vs learned agent behavior"}
              </p>
            </div>

            {/* Mode Toggle + Guide Button */}
            <div className="flex gap-1 flex-wrap">
              <button
                onClick={() => setAgentMode("utility")}
                className="flex items-center gap-2 px-4 py-2 transition-colors"
                style={{
                  background: agentMode === "utility" ? "#1a2a14" : "#141414",
                  color: agentMode === "utility" ? "#6b9f3a" : "#666666",
                  border: `2px solid ${agentMode === "utility" ? "#3d6620" : "#2a2a2a"}`,
                  fontFamily: "monospace",
                  fontSize: "11px",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}
              >
                <Footprints className="w-4 h-4" />
                Utility
              </button>
              <button
                onClick={() => setAgentMode("q-learning")}
                className="flex items-center gap-2 px-4 py-2 transition-colors"
                style={{
                  background: agentMode === "q-learning" ? "#1a2a14" : "#141414",
                  color: agentMode === "q-learning" ? "#6b9f3a" : "#666666",
                  border: `2px solid ${agentMode === "q-learning" ? "#3d6620" : "#2a2a2a"}`,
                  fontFamily: "monospace",
                  fontSize: "11px",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}
              >
                <Brain className="w-4 h-4" />
                Q-Learning
              </button>
              <button
                onClick={() => setAgentMode("comparison")}
                className="flex items-center gap-2 px-4 py-2 transition-colors"
                style={{
                  background: agentMode === "comparison" ? "#1a2a14" : "#141414",
                  color: agentMode === "comparison" ? "#6b9f3a" : "#666666",
                  border: `2px solid ${agentMode === "comparison" ? "#3d6620" : "#2a2a2a"}`,
                  fontFamily: "monospace",
                  fontSize: "11px",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}
              >
                <GitCompare className="w-4 h-4" />
                Compare
              </button>

              {/* Separator */}
              <div style={{ width: "1px", background: "#2a2a2a", margin: "4px 4px" }} />

              {/* Guide Button */}
              <button
                onClick={() => setShowHelpAccordion(!showHelpAccordion)}
                className="flex items-center gap-2 px-3 py-2 transition-colors"
                title="Show/hide quick reference guide"
                style={{
                  background: showHelpAccordion ? "#1a2a14" : "#141414",
                  color: showHelpAccordion ? "#6b9f3a" : "#666666",
                  border: `2px solid ${showHelpAccordion ? "#3d6620" : "#2a2a2a"}`,
                  fontFamily: "monospace",
                  fontSize: "11px",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}
              >
                <HelpCircle className="w-4 h-4" />
                Guide
              </button>
            </div>
          </div>
        </div>

        {/* Help Accordion (inline, below header) */}
        <HelpAccordion isOpen={showHelpAccordion} onClose={() => setShowHelpAccordion(false)} />

        {error && (
          <div
            className="fixed bottom-4 right-4 z-50"
            style={{
              background: "#1a1010",
              border: "2px solid #0a0a0a",
              borderTopColor: "#3a2020",
              borderLeftColor: "#3a2020",
              padding: "8px 12px",
              fontFamily: "monospace",
              fontSize: "11px",
              color: "#ff6060",
              boxShadow: "4px 4px 0 rgba(0,0,0,0.5)",
            }}
          >
            <div className="flex items-center gap-2">
              <span style={{ color: "#ff4040" }}>!</span>
              <span>{error}</span>
              <button
                onClick={() => setError(null)}
                style={{
                  marginLeft: "8px",
                  padding: "2px 6px",
                  background: "#2a1a1a",
                  border: "1px solid #3a2020",
                  color: "#888888",
                  cursor: "pointer",
                }}
              >
                ×
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-5">
          {/* Left sidebar: Controls */}
          <div className="lg:col-span-3 space-y-3 order-2 lg:order-1">
            {/* Utility Mode Controls */}
            {(agentMode === "utility" || agentMode === "comparison") && (
              <>
                <PixelPanel title="Agent Psychology">
                  <div className="space-y-4">
                    <PixelMinimapSlider
                      label="Time Sensitivity (κ)"
                      value={agent.kappa}
                      onChange={(v) => setAgent((prev) => ({ ...prev, kappa: v }))}
                      min={0}
                      max={1}
                      step={0.01}
                    />
                    <PixelMinimapSlider
                      label="Norm Aversion (η)"
                      value={agent.eta}
                      onChange={(v) => setAgent((prev) => ({ ...prev, eta: v }))}
                      min={0}
                      max={1}
                      step={0.01}
                    />
                    <PixelMinimapSlider
                      label="Risk Aversion (ρ)"
                      value={agent.rho}
                      onChange={(v) => setAgent((prev) => ({ ...prev, rho: v }))}
                      min={0}
                      max={1}
                      step={0.01}
                    />
                    <PixelMinimapSlider
                      label="Habit Strength (h)"
                      value={agent.habitStrength}
                      onChange={(v) => setAgent((prev) => ({ ...prev, habitStrength: v }))}
                      min={0}
                      max={1}
                      step={0.01}
                    />
                  </div>
                </PixelPanel>

                <PixelPanel title="Environment">
                  <div className="space-y-3">
                    <PixelSelect
                      label="Time Advantage (ΔT)"
                      value={agent.deltaT.toString()}
                      onChange={(v) => setAgent((prev) => ({ ...prev, deltaT: Number(v) }))}
                      options={[
                        { value: "2", label: "Small (2 steps)" },
                        { value: "5", label: "Medium (5 steps)" },
                        { value: "8", label: "Large (8 steps)" },
                      ]}
                    />

                    <PixelSelect
                      label="Norm Level"
                      value={agent.normLevel}
                      onChange={(v) => setAgent((prev) => ({ ...prev, normLevel: v as NormLevel }))}
                      options={[
                        { value: "none", label: "No Sign" },
                        { value: "soft", label: "Soft Sign" },
                        { value: "strict", label: "Strict Prohibition" },
                      ]}
                    />

                    <PixelSelect
                      label="Safety Level"
                      value={agent.safetyLevel}
                      onChange={(v) => setAgent((prev) => ({ ...prev, safetyLevel: v as SafetyLevel }))}
                      options={[
                        { value: "safe", label: "Safe" },
                        { value: "some_risk", label: "Some Risk" },
                        { value: "dangerous", label: "Dangerous" },
                      ]}
                    />

                    <PixelDivider variant="dotted" spacing="sm" />

                    <PixelToggle
                      label="Noisy Perception"
                      checked={agent.noisyPerception}
                      onChange={(checked) => setAgent((prev) => ({ ...prev, noisyPerception: checked }))}
                    />
                  </div>
                </PixelPanel>

                {agentMode === "utility" && (
                  <PixelPanel title="Run Controls">
                    <div className="space-y-3">
                      <PixelButton onClick={handleRunEpisode} className="w-full" size="lg" disabled={isRunning}>
                        {isRunning ? (
                          <>
                            <div className="w-4 h-4 border-2 border-t-transparent border-current rounded-full animate-spin" />
                            <span>Running...</span>
                          </>
                        ) : (
                          <>
                            <Footprints className="w-4 h-4" />
                            <span>Run Episode</span>
                          </>
                        )}
                      </PixelButton>

                      <div className="flex gap-2">
                        <input
                          type="number"
                          value={multipleEpisodes}
                          onChange={(e) => setMultipleEpisodes(Number(e.target.value))}
                          min={1}
                          max={1000}
                          style={{
                            flex: 1,
                            height: "32px",
                            padding: "0 8px",
                            background: "#141414",
                            border: "2px solid #0a0a0a",
                            borderTopColor: "#2a2a2a",
                            borderLeftColor: "#2a2a2a",
                            color: "#c0c0c0",
                            fontFamily: "monospace",
                            fontSize: "12px",
                            boxShadow: "inset 1px 1px 0 rgba(255,255,255,0.03)",
                          }}
                        />
                        <PixelButton onClick={handleRunMultiple} disabled={runningMultiple} variant="secondary" size="md">
                          {runningMultiple ? (
                            <div className="w-4 h-4 border-2 border-t-transparent border-current rounded-full animate-spin" />
                          ) : (
                            <Footprints className="w-4 h-4" />
                          )}
                        </PixelButton>
                      </div>

                      {statistics && (
                        <>
                          <PixelDivider variant="dashed" spacing="sm" />
                          <p
                            style={{
                              fontSize: "9px",
                              color: "#888888",
                              fontFamily: "monospace",
                              fontStyle: "italic",
                              textTransform: "uppercase",
                              letterSpacing: "0.05em",
                            }}
                          >
                            {statistics.shortcutRate > 70
                              ? "Agent strongly prefers shortcut"
                              : statistics.shortcutRate > 30
                                ? "Mixed decision behavior"
                                : "Agent follows official path"}
                          </p>
                        </>
                      )}
                    </div>
                  </PixelPanel>
                )}

                {/* Statistics */}
                {statistics && agentMode === "utility" && (
                  <PixelPanel title="Statistics">
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span
                          style={{ fontSize: "9px", color: "#888888", fontFamily: "monospace", letterSpacing: "0.1em" }}
                        >
                          EPISODES
                        </span>
                        <PixelBadge value={statistics.totalEpisodes} size="sm" />
                      </div>
                      <div className="flex justify-between items-center">
                        <span
                          style={{ fontSize: "9px", color: "#888888", fontFamily: "monospace", letterSpacing: "0.1em" }}
                        >
                          SHORTCUT RATE
                        </span>
                        <PixelBadge value={`${statistics.shortcutRate.toFixed(1)}%`} size="sm" variant="success" />
                      </div>
                      <PixelProgressBar value={statistics.shortcutRate} segments={12} variant="success" />
                    </div>
                  </PixelPanel>
                )}
              </>
            )}

            {/* Q-Learning Mode Controls */}
            {(agentMode === "q-learning" || agentMode === "comparison") && (
              <TrainingPanel
                params={qParams}
                onParamsChange={handleParamsChange}
                statistics={qTrainingStats}
                isTraining={isTraining}
                onStartTraining={handleStartTraining}
                onPauseTraining={handlePauseTraining}
                onResetTraining={handleResetTraining}
                onBatchTrain={handleBatchTrain}
                trainingSpeed={trainingSpeed}
                onSpeedChange={setTrainingSpeed}
                targetEpisodes={targetEpisodes}
                onTargetChange={setTargetEpisodes}
              />
            )}
          </div>

          {/* Center: Grid visualization */}
          <div className="lg:col-span-6 order-1 lg:order-2">
            <GridCanvas
              gridSize={GRID_SIZE}
              start={START}
              goal={GOAL}
              officialPath={OFFICIAL_PATH}
              shortcutPath={SHORTCUT_PATH}
              chosenPath={displayPath}
            />

            {/* Model Summary */}
            <PixelPanel title="Model Summary" className="mt-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="flex justify-between items-center">
                  <span style={{ fontSize: "9px", color: "#888888", fontFamily: "monospace", letterSpacing: "0.1em" }}>
                    OFFICIAL PATH
                  </span>
                  <PixelBadge value={`${OFFICIAL_PATH.length} steps`} size="sm" />
                </div>
                <div className="flex justify-between items-center">
                  <span style={{ fontSize: "9px", color: "#888888", fontFamily: "monospace", letterSpacing: "0.1em" }}>
                    SHORTCUT PATH
                  </span>
                  <PixelBadge value={`${SHORTCUT_PATH.length} steps`} size="sm" variant="success" />
                </div>
                <div className="flex justify-between items-center">
                  <span style={{ fontSize: "9px", color: "#888888", fontFamily: "monospace", letterSpacing: "0.1em" }}>
                    TIME SAVED
                  </span>
                  <PixelBadge
                    value={`${OFFICIAL_PATH.length - SHORTCUT_PATH.length} steps`}
                    size="sm"
                    variant="warning"
                  />
                </div>
                <div className="flex justify-between items-center">
                  <span style={{ fontSize: "9px", color: "#888888", fontFamily: "monospace", letterSpacing: "0.1em" }}>
                    EFFICIENCY GAIN
                  </span>
                  <PixelBadge
                    value={`${Math.round(((OFFICIAL_PATH.length - SHORTCUT_PATH.length) / OFFICIAL_PATH.length) * 100)}%`}
                    size="sm"
                    variant="success"
                  />
                </div>
              </div>
            </PixelPanel>

            {/* Compare Mode Tabbed Dashboard */}
            {agentMode === "comparison" && (
              <PixelPanel title="Comparison Dashboard" className="mt-3">
                {/* Tab Buttons */}
                <div className="flex gap-1 mb-3">
                  {(["scenario", "statistics", "history"] as const).map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setCompareTab(tab)}
                      style={{
                        flex: 1,
                        padding: "6px 8px",
                        fontSize: "9px",
                        fontFamily: "monospace",
                        textTransform: "uppercase",
                        letterSpacing: "0.05em",
                        background: compareTab === tab ? "#1a2a14" : "#141414",
                        color: compareTab === tab ? "#6b9f3a" : "#666666",
                        border: `1px solid ${compareTab === tab ? "#3d6620" : "#2a2a2a"}`,
                        cursor: "pointer",
                      }}
                    >
                      {tab}
                    </button>
                  ))}
                </div>

                {/* Tab Content */}
                {compareTab === "scenario" && (
                  <div className="space-y-3">
                    {/* Current State */}
                    <div>
                      <span
                        style={{
                          fontSize: "8px",
                          color: "#555555",
                          fontFamily: "monospace",
                          textTransform: "uppercase",
                          letterSpacing: "0.1em",
                        }}
                      >
                        Current Scenario
                      </span>
                      <div className="flex gap-2 mt-2 flex-wrap">
                        <PixelBadge
                          label="ΔT"
                          value={agent.deltaT === 2 ? "Small" : agent.deltaT === 5 ? "Medium" : "Large"}
                          size="sm"
                          variant="warning"
                        />
                        <PixelBadge
                          label="Norm"
                          value={agent.normLevel === "none" ? "None" : agent.normLevel === "soft" ? "Soft" : "Strict"}
                          size="sm"
                        />
                        <PixelBadge
                          label="Safety"
                          value={agent.safetyLevel === "safe" ? "Safe" : agent.safetyLevel === "some_risk" ? "Risky" : "Danger"}
                          size="sm"
                          variant={agent.safetyLevel === "dangerous" ? "danger" : "default"}
                        />
                      </div>
                    </div>

                    <PixelDivider variant="dotted" spacing="sm" />

                    {/* Model Explainer */}
                    <div className="grid grid-cols-2 gap-3">
                      <div
                        style={{
                          padding: "8px",
                          background: "#0d0d0d",
                          border: "1px solid #1a1a1a",
                        }}
                      >
                        <span
                          style={{
                            fontSize: "9px",
                            color: "#6b9f3a",
                            fontFamily: "monospace",
                            fontWeight: 600,
                            display: "block",
                            marginBottom: "4px",
                          }}
                        >
                          UTILITY MODEL
                        </span>
                        <span
                          style={{
                            fontSize: "8px",
                            color: "#888888",
                            fontFamily: "monospace",
                            lineHeight: 1.4,
                          }}
                        >
                          Fixed weights (κ, η, ρ, h) calculate decision probability based on time, norms, safety, habit.
                        </span>
                      </div>
                      <div
                        style={{
                          padding: "8px",
                          background: "#0d0d0d",
                          border: "1px solid #1a1a1a",
                        }}
                      >
                        <span
                          style={{
                            fontSize: "9px",
                            color: "#d4a520",
                            fontFamily: "monospace",
                            fontWeight: 600,
                            display: "block",
                            marginBottom: "4px",
                          }}
                        >
                          Q-LEARNING
                        </span>
                        <span
                          style={{
                            fontSize: "8px",
                            color: "#888888",
                            fontFamily: "monospace",
                            lineHeight: 1.4,
                          }}
                        >
                          Learns optimal behavior through trial-and-error. Values emerge from experience, not fixed parameters.
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {compareTab === "statistics" && (
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span style={{ fontSize: "9px", color: "#888888", fontFamily: "monospace" }}>
                        TOTAL COMPARISONS
                      </span>
                      <PixelBadge value={comparisonStats.totalRuns} size="sm" />
                    </div>

                    <div className="flex justify-between items-center">
                      <span style={{ fontSize: "9px", color: "#888888", fontFamily: "monospace" }}>
                        AGREEMENT RATE
                      </span>
                      <PixelBadge
                        value={
                          comparisonStats.totalRuns > 0
                            ? `${((comparisonStats.agreements / comparisonStats.totalRuns) * 100).toFixed(1)}%`
                            : "—"
                        }
                        size="sm"
                        variant="success"
                      />
                    </div>
                    {comparisonStats.totalRuns > 0 && (
                      <PixelProgressBar
                        value={(comparisonStats.agreements / comparisonStats.totalRuns) * 100}
                        segments={10}
                        variant="success"
                      />
                    )}

                    <PixelDivider variant="dotted" spacing="sm" />

                    <div className="grid grid-cols-2 gap-2">
                      <div className="flex justify-between items-center">
                        <span style={{ fontSize: "8px", color: "#666666", fontFamily: "monospace" }}>
                          Utility→Shortcut
                        </span>
                        <PixelBadge value={comparisonStats.utilityShortcuts} size="sm" />
                      </div>
                      <div className="flex justify-between items-center">
                        <span style={{ fontSize: "8px", color: "#666666", fontFamily: "monospace" }}>
                          Q-Learn→Shortcut
                        </span>
                        <PixelBadge value={comparisonStats.qLearningShortcuts} size="sm" />
                      </div>
                    </div>

                    <button
                      onClick={() =>
                        setComparisonStats({ totalRuns: 0, agreements: 0, utilityShortcuts: 0, qLearningShortcuts: 0 })
                      }
                      style={{
                        width: "100%",
                        padding: "6px",
                        fontSize: "9px",
                        fontFamily: "monospace",
                        textTransform: "uppercase",
                        background: "#1a1a1a",
                        color: "#666666",
                        border: "1px solid #2a2a2a",
                        cursor: "pointer",
                      }}
                    >
                      Reset Stats
                    </button>
                  </div>
                )}

                {compareTab === "history" && (
                  <div className="space-y-2">
                    {decisionHistory.length === 0 ? (
                      <p
                        style={{
                          fontSize: "9px",
                          color: "#555555",
                          fontFamily: "monospace",
                          textAlign: "center",
                          padding: "20px 0",
                        }}
                      >
                        No decisions yet. Click "Compare Episode" to start.
                      </p>
                    ) : (
                      <div style={{ maxHeight: "200px", overflowY: "auto" }}>
                        {decisionHistory.map((item, idx) => (
                          <div
                            key={idx}
                            style={{
                              padding: "6px 8px",
                              marginBottom: "4px",
                              background: item.agreed ? "#0d1a0d" : "#1a0d0d",
                              border: `1px solid ${item.agreed ? "#1a2a1a" : "#2a1a1a"}`,
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                            }}
                          >
                            <span
                              style={{
                                fontSize: "8px",
                                color: "#666666",
                                fontFamily: "monospace",
                              }}
                            >
                              ΔT:{item.state.deltaT} {item.state.norm} {item.state.safety}
                            </span>
                            <div className="flex items-center gap-2">
                              <span
                                style={{
                                  fontSize: "8px",
                                  fontFamily: "monospace",
                                  color: item.utilityDecision ? "#6b9f3a" : "#6b6baf",
                                }}
                              >
                                U:{item.utilityDecision ? "S" : "O"}
                              </span>
                              <span
                                style={{
                                  fontSize: "8px",
                                  fontFamily: "monospace",
                                  color: item.qLearningDecision ? "#6b9f3a" : "#6b6baf",
                                }}
                              >
                                Q:{item.qLearningDecision ? "S" : "O"}
                              </span>
                              <span
                                style={{
                                  fontSize: "10px",
                                  color: item.agreed ? "#6b9f3a" : "#a55050",
                                }}
                              >
                                {item.agreed ? "✓" : "✗"}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </PixelPanel>
            )}

          </div>

          {/* Right sidebar: Results */}
          <div className="lg:col-span-3 order-3 space-y-3">
            {agentMode === "utility" && <DecisionPanel result={episodeResult} agent={agent} />}

            {agentMode === "q-learning" && qEpisodeResult && (
              <PixelPanel title="Episode Result">
                <div className="space-y-3">
                  {/* Decision */}
                  <div
                    style={{
                      padding: "8px 12px",
                      background: qEpisodeResult.shortcutTaken ? "#1a2a14" : "#1a1a2a",
                      border: `2px solid ${qEpisodeResult.shortcutTaken ? "#3d6620" : "#2a2a4a"}`,
                      textAlign: "center",
                    }}
                  >
                    <span
                      style={{
                        fontSize: "14px",
                        fontWeight: 600,
                        fontFamily: "monospace",
                        color: qEpisodeResult.shortcutTaken ? "#6b9f3a" : "#6b6baf",
                      }}
                    >
                      {qEpisodeResult.shortcutTaken ? "SHORTCUT" : "OFFICIAL"}
                    </span>
                  </div>

                  {/* Stats */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span style={{ fontSize: "9px", color: "#666666", fontFamily: "monospace" }}>Episode</span>
                      <PixelBadge value={qEpisodeResult.episode} size="sm" />
                    </div>
                    <div className="flex justify-between items-center">
                      <span style={{ fontSize: "9px", color: "#666666", fontFamily: "monospace" }}>Reward</span>
                      <PixelBadge
                        value={qEpisodeResult.reward.toFixed(2)}
                        size="sm"
                        variant={qEpisodeResult.reward >= 0 ? "success" : "danger"}
                      />
                    </div>
                    <div className="flex justify-between items-center">
                      <span style={{ fontSize: "9px", color: "#666666", fontFamily: "monospace" }}>Q-Value</span>
                      <PixelBadge value={qEpisodeResult.qValueAfter.toFixed(2)} size="sm" variant="success" />
                    </div>
                    <div className="flex justify-between items-center">
                      <span style={{ fontSize: "9px", color: "#666666", fontFamily: "monospace" }}>Action Type</span>
                      <PixelBadge
                        value={qEpisodeResult.explorationUsed ? "Explore" : "Exploit"}
                        size="sm"
                        variant={qEpisodeResult.explorationUsed ? "warning" : "success"}
                      />
                    </div>
                  </div>

                  <PixelDivider variant="dotted" spacing="sm" />

                  {/* Reward Breakdown */}
                  <div className="space-y-1">
                    <span
                      style={{
                        fontSize: "8px",
                        color: "#555555",
                        fontFamily: "monospace",
                        textTransform: "uppercase",
                        letterSpacing: "0.1em",
                      }}
                    >
                      Reward Breakdown
                    </span>
                    <div className="flex justify-between">
                      <span style={{ fontSize: "9px", color: "#666666", fontFamily: "monospace" }}>Time</span>
                      <span style={{ fontSize: "9px", color: "#6b9f3a", fontFamily: "monospace" }}>
                        +{qEpisodeResult.rewardBreakdown.timeReward.toFixed(1)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span style={{ fontSize: "9px", color: "#666666", fontFamily: "monospace" }}>Norm</span>
                      <span style={{ fontSize: "9px", color: "#a55050", fontFamily: "monospace" }}>
                        {qEpisodeResult.rewardBreakdown.normPenalty.toFixed(1)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span style={{ fontSize: "9px", color: "#666666", fontFamily: "monospace" }}>Safety</span>
                      <span style={{ fontSize: "9px", color: "#a55050", fontFamily: "monospace" }}>
                        {qEpisodeResult.rewardBreakdown.safetyPenalty.toFixed(1)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span style={{ fontSize: "9px", color: "#666666", fontFamily: "monospace" }}>Goal</span>
                      <span style={{ fontSize: "9px", color: "#6b9f3a", fontFamily: "monospace" }}>
                        +{qEpisodeResult.rewardBreakdown.goalBonus.toFixed(1)}
                      </span>
                    </div>
                  </div>
                </div>
              </PixelPanel>
            )}

            {agentMode === "comparison" && (
              <AgentComparison
                utilityResult={episodeResult}
                qResult={qEpisodeResult}
                currentState={currentQState}
              />
            )}

            {/* Q-Learning Visualizations - moved to right sidebar */}
            {(agentMode === "q-learning" || agentMode === "comparison") && (
              <>
                <LearningCurve
                  rewardHistory={qTrainingStats.rewardHistory}
                  shortcutRateHistory={qTrainingStats.shortcutRateHistory}
                  height={140}
                />
                <QValueHeatmap qValues={qValues} />
              </>
            )}

            {agentMode === "comparison" && (
              <PixelPanel title="Run Both Agents">
                <div className="space-y-3">
                  <PixelButton
                    onClick={() => {
                      // Run utility model
                      const utilityResult = runEpisode(agent, SHORTCUT_PATH)
                      setEpisodeResult(utilityResult)
                      setAgent((prev) => ({ ...prev, lastTookShortcut: utilityResult.shortcutTaken }))

                      // Run Q-learning model
                      if (qAgentRef.current) {
                        const qResult = runTrainingEpisode(qAgentRef.current, SHORTCUT_PATH, currentQState)
                        setQEpisodeResult(qResult)
                        setQTrainingStats((prev) =>
                          updateStatistics(prev, qResult, qAgentRef.current!.getEpsilon())
                        )

                        // Track comparison stats
                        const agreed = utilityResult.shortcutTaken === qResult.shortcutTaken
                        setComparisonStats((prev) => ({
                          totalRuns: prev.totalRuns + 1,
                          agreements: prev.agreements + (agreed ? 1 : 0),
                          utilityShortcuts: prev.utilityShortcuts + (utilityResult.shortcutTaken ? 1 : 0),
                          qLearningShortcuts: prev.qLearningShortcuts + (qResult.shortcutTaken ? 1 : 0),
                        }))

                        // Track decision history (keep last 10)
                        setDecisionHistory((prev) => [
                          {
                            state: {
                              deltaT: agent.deltaT,
                              norm: agent.normLevel,
                              safety: agent.safetyLevel,
                            },
                            utilityDecision: utilityResult.shortcutTaken,
                            qLearningDecision: qResult.shortcutTaken,
                            agreed,
                          },
                          ...prev.slice(0, 9),
                        ])
                      }
                    }}
                    className="w-full"
                    size="lg"
                    disabled={isRunning}
                  >
                    <GitCompare className="w-4 h-4" />
                    <span>Compare Episode</span>
                  </PixelButton>
                  <p
                    style={{
                      fontSize: "8px",
                      color: "#666666",
                      fontFamily: "monospace",
                      textAlign: "center",
                    }}
                  >
                    Runs both agents on same state
                  </p>
                </div>
              </PixelPanel>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
