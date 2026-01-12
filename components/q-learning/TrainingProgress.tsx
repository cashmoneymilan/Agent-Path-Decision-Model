"use client"

import { PixelProgressBar } from "@/components/pixel-ui"
import type { TrainingStatistics } from "@/lib/q-learning"

interface TrainingProgressProps {
  statistics: TrainingStatistics
  targetEpisodes: number
  isTraining: boolean
}

export function TrainingProgress({ statistics, targetEpisodes, isTraining }: TrainingProgressProps) {
  const progress = (statistics.episodesCompleted / targetEpisodes) * 100

  return (
    <div className="space-y-3">
      {/* Episode Progress */}
      <div>
        <div className="flex justify-between items-center mb-1">
          <span
            style={{
              fontSize: "9px",
              color: "#666666",
              fontFamily: "monospace",
              textTransform: "uppercase",
              letterSpacing: "0.1em",
            }}
          >
            Episodes
          </span>
          <span
            style={{
              fontSize: "10px",
              color: "#6b9f3a",
              fontFamily: "monospace",
            }}
          >
            {statistics.episodesCompleted} / {targetEpisodes}
          </span>
        </div>
        <PixelProgressBar value={progress} segments={12} variant="success" />
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 gap-2">
        {/* Epsilon */}
        <div
          style={{
            background: "#0d0d0d",
            padding: "6px 8px",
            border: "1px solid #1a1a1a",
          }}
        >
          <span
            style={{
              fontSize: "8px",
              color: "#555555",
              fontFamily: "monospace",
              textTransform: "uppercase",
              letterSpacing: "0.1em",
              display: "block",
            }}
          >
            Epsilon (ε)
          </span>
          <span
            style={{
              fontSize: "14px",
              color: "#d4a520",
              fontFamily: "monospace",
              fontWeight: 600,
            }}
          >
            {statistics.currentEpsilon.toFixed(3)}
          </span>
        </div>

        {/* Average Reward */}
        <div
          style={{
            background: "#0d0d0d",
            padding: "6px 8px",
            border: "1px solid #1a1a1a",
          }}
        >
          <span
            style={{
              fontSize: "8px",
              color: "#555555",
              fontFamily: "monospace",
              textTransform: "uppercase",
              letterSpacing: "0.1em",
              display: "block",
            }}
          >
            Avg Reward
          </span>
          <span
            style={{
              fontSize: "14px",
              color: statistics.averageReward >= 0 ? "#6b9f3a" : "#a55050",
              fontFamily: "monospace",
              fontWeight: 600,
            }}
          >
            {statistics.averageReward.toFixed(2)}
          </span>
        </div>
      </div>

      {/* Shortcut Rate */}
      <div>
        <div className="flex justify-between items-center mb-1">
          <span
            style={{
              fontSize: "9px",
              color: "#666666",
              fontFamily: "monospace",
              textTransform: "uppercase",
              letterSpacing: "0.1em",
            }}
          >
            Shortcut Rate
          </span>
          <span
            style={{
              fontSize: "10px",
              color: "#6b9f3a",
              fontFamily: "monospace",
            }}
          >
            {statistics.shortcutRate.toFixed(1)}%
          </span>
        </div>
        <PixelProgressBar value={statistics.shortcutRate} segments={10} variant="success" />
      </div>

      {/* Training Status Indicator */}
      <div
        className="flex items-center gap-2"
        style={{
          padding: "4px 8px",
          background: isTraining ? "#1a2a14" : "#1a1a1a",
          border: `1px solid ${isTraining ? "#3d6620" : "#2a2a2a"}`,
        }}
      >
        <div
          className={isTraining ? "animate-pulse" : ""}
          style={{
            width: "6px",
            height: "6px",
            borderRadius: "50%",
            background: isTraining ? "#6b9f3a" : "#444444",
            boxShadow: isTraining ? "0 0 6px #6b9f3a" : "none",
          }}
        />
        <span
          style={{
            fontSize: "9px",
            color: isTraining ? "#6b9f3a" : "#666666",
            fontFamily: "monospace",
            textTransform: "uppercase",
            letterSpacing: "0.1em",
          }}
        >
          {isTraining ? "Training..." : "Idle"}
        </span>
      </div>
    </div>
  )
}
