"use client"

import { PixelPanel, PixelButton, PixelDivider } from "@/components/pixel-ui"
import { PixelMinimapSlider } from "@/components/pixel-minimap-slider"
import { TrainingProgress } from "./TrainingProgress"
import { Play, Pause, RotateCcw, Zap } from "lucide-react"
import type { QLearningParams, TrainingStatistics, TrainingSpeed } from "@/lib/q-learning"
import { TRAINING_SPEEDS } from "@/lib/q-learning"

interface TrainingPanelProps {
  params: QLearningParams
  onParamsChange: (params: QLearningParams) => void
  statistics: TrainingStatistics
  isTraining: boolean
  onStartTraining: () => void
  onPauseTraining: () => void
  onResetTraining: () => void
  onBatchTrain: (episodes: number) => void
  trainingSpeed: TrainingSpeed
  onSpeedChange: (speed: TrainingSpeed) => void
  targetEpisodes: number
  onTargetChange: (target: number) => void
}

export function TrainingPanel({
  params,
  onParamsChange,
  statistics,
  isTraining,
  onStartTraining,
  onPauseTraining,
  onResetTraining,
  onBatchTrain,
  trainingSpeed,
  onSpeedChange,
  targetEpisodes,
  onTargetChange,
}: TrainingPanelProps) {
  const speeds: TrainingSpeed[] = ["slow", "medium", "fast", "instant"]

  return (
    <div className="space-y-3">
      {/* Hyperparameters Panel */}
      <PixelPanel title="Q-Learning Parameters">
        <div className="space-y-4">
          <PixelMinimapSlider
            label="Learning Rate (α)"
            value={params.alpha}
            onChange={(v) => onParamsChange({ ...params, alpha: v })}
            min={0.01}
            max={1}
            step={0.01}
          />
          <PixelMinimapSlider
            label="Discount Factor (γ)"
            value={params.gamma}
            onChange={(v) => onParamsChange({ ...params, gamma: v })}
            min={0}
            max={1}
            step={0.01}
          />
          <PixelMinimapSlider
            label="Exploration Rate (ε)"
            value={params.epsilon}
            onChange={(v) => onParamsChange({ ...params, epsilon: v })}
            min={0}
            max={1}
            step={0.01}
          />
          <PixelMinimapSlider
            label="Epsilon Decay"
            value={params.epsilonDecay}
            onChange={(v) => onParamsChange({ ...params, epsilonDecay: v })}
            min={0.9}
            max={1}
            step={0.001}
          />
        </div>
      </PixelPanel>

      {/* Training Controls Panel */}
      <PixelPanel title="Training Controls">
        <div className="space-y-3">
          {/* Speed Selection */}
          <div>
            <span
              style={{
                fontSize: "8px",
                color: "#666666",
                fontFamily: "monospace",
                textTransform: "uppercase",
                letterSpacing: "0.1em",
                display: "block",
                marginBottom: "6px",
              }}
            >
              Training Speed
            </span>
            <div className="flex gap-1">
              {speeds.map((speed) => (
                <button
                  key={speed}
                  onClick={() => onSpeedChange(speed)}
                  disabled={isTraining}
                  style={{
                    flex: 1,
                    padding: "4px 6px",
                    fontSize: "9px",
                    fontFamily: "monospace",
                    textTransform: "uppercase",
                    background: trainingSpeed === speed ? "#1a2a14" : "#141414",
                    color: trainingSpeed === speed ? "#6b9f3a" : "#666666",
                    border: `1px solid ${trainingSpeed === speed ? "#3d6620" : "#2a2a2a"}`,
                    cursor: isTraining ? "not-allowed" : "pointer",
                    opacity: isTraining ? 0.5 : 1,
                  }}
                >
                  {speed}
                </button>
              ))}
            </div>
          </div>

          {/* Target Episodes */}
          <div>
            <span
              style={{
                fontSize: "8px",
                color: "#666666",
                fontFamily: "monospace",
                textTransform: "uppercase",
                letterSpacing: "0.1em",
                display: "block",
                marginBottom: "6px",
              }}
            >
              Target Episodes
            </span>
            <div className="flex gap-1">
              {[100, 500, 1000, 5000].map((target) => (
                <button
                  key={target}
                  onClick={() => onTargetChange(target)}
                  disabled={isTraining}
                  style={{
                    flex: 1,
                    padding: "4px 6px",
                    fontSize: "9px",
                    fontFamily: "monospace",
                    background: targetEpisodes === target ? "#1a2a14" : "#141414",
                    color: targetEpisodes === target ? "#6b9f3a" : "#666666",
                    border: `1px solid ${targetEpisodes === target ? "#3d6620" : "#2a2a2a"}`,
                    cursor: isTraining ? "not-allowed" : "pointer",
                    opacity: isTraining ? 0.5 : 1,
                  }}
                >
                  {target}
                </button>
              ))}
            </div>
          </div>

          <PixelDivider variant="dotted" spacing="sm" />

          {/* Control Buttons */}
          <div className="flex gap-2">
            {!isTraining ? (
              <PixelButton onClick={onStartTraining} className="flex-1" size="lg">
                <Play className="w-4 h-4" />
                <span>Train</span>
              </PixelButton>
            ) : (
              <PixelButton onClick={onPauseTraining} className="flex-1" size="lg" variant="secondary">
                <Pause className="w-4 h-4" />
                <span>Pause</span>
              </PixelButton>
            )}
            <PixelButton onClick={onResetTraining} variant="danger" size="lg" disabled={isTraining}>
              <RotateCcw className="w-4 h-4" />
            </PixelButton>
          </div>

          {/* Batch Training */}
          <div className="flex gap-2">
            <PixelButton
              onClick={() => onBatchTrain(100)}
              variant="secondary"
              size="md"
              className="flex-1"
              disabled={isTraining}
            >
              <Zap className="w-3 h-3" />
              <span>+100</span>
            </PixelButton>
            <PixelButton
              onClick={() => onBatchTrain(500)}
              variant="secondary"
              size="md"
              className="flex-1"
              disabled={isTraining}
            >
              <Zap className="w-3 h-3" />
              <span>+500</span>
            </PixelButton>
          </div>
        </div>
      </PixelPanel>

      {/* Training Progress Panel */}
      <PixelPanel title="Training Progress">
        <TrainingProgress
          statistics={statistics}
          targetEpisodes={targetEpisodes}
          isTraining={isTraining}
        />
      </PixelPanel>
    </div>
  )
}
