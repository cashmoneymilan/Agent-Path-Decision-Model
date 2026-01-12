"use client"

import { useMemo, useState } from "react"
import { PixelPanel } from "@/components/pixel-ui"
import { calculateMovingAverage } from "@/lib/q-learning"

interface LearningCurveProps {
  rewardHistory: number[]
  shortcutRateHistory: number[]
  height?: number
}

export function LearningCurve({ rewardHistory, shortcutRateHistory, height = 180 }: LearningCurveProps) {
  const [showRaw, setShowRaw] = useState(false)
  const [metric, setMetric] = useState<"reward" | "shortcut">("reward")
  const windowSize = 50

  const data = metric === "reward" ? rewardHistory : shortcutRateHistory
  const smoothedData = useMemo(() => calculateMovingAverage(data, windowSize), [data, windowSize])

  // Calculate chart dimensions
  const padding = { top: 20, right: 10, bottom: 30, left: 45 }
  const chartWidth = 320
  const chartHeight = height
  const innerWidth = chartWidth - padding.left - padding.right
  const innerHeight = chartHeight - padding.top - padding.bottom

  // Calculate scales
  const displayData = showRaw ? data : smoothedData
  const xScale = (i: number) => (displayData.length > 1 ? (i / (displayData.length - 1)) * innerWidth : 0)

  const minY = metric === "shortcut" ? 0 : Math.min(0, ...displayData)
  const maxY = metric === "shortcut" ? 100 : Math.max(1, ...displayData)
  const yRange = maxY - minY || 1
  const yScale = (v: number) => innerHeight - ((v - minY) / yRange) * innerHeight

  // Generate path
  const pathD = useMemo(() => {
    if (displayData.length < 2) return ""
    return displayData
      .map((v, i) => `${i === 0 ? "M" : "L"} ${xScale(i)} ${yScale(v)}`)
      .join(" ")
  }, [displayData, innerWidth, innerHeight, minY, yRange])

  // Y-axis ticks
  const yTicks = useMemo(() => {
    const ticks: number[] = []
    const step = yRange / 4
    for (let i = 0; i <= 4; i++) {
      ticks.push(minY + step * i)
    }
    return ticks
  }, [minY, yRange])

  return (
    <PixelPanel title="Learning Curve">
      <div className="space-y-2">
        {/* Metric Toggle */}
        <div className="flex gap-1">
          <button
            onClick={() => setMetric("reward")}
            style={{
              flex: 1,
              padding: "3px 6px",
              fontSize: "9px",
              fontFamily: "monospace",
              textTransform: "uppercase",
              background: metric === "reward" ? "#1a2a14" : "#141414",
              color: metric === "reward" ? "#6b9f3a" : "#666666",
              border: `1px solid ${metric === "reward" ? "#3d6620" : "#2a2a2a"}`,
              cursor: "pointer",
            }}
          >
            Reward
          </button>
          <button
            onClick={() => setMetric("shortcut")}
            style={{
              flex: 1,
              padding: "3px 6px",
              fontSize: "9px",
              fontFamily: "monospace",
              textTransform: "uppercase",
              background: metric === "shortcut" ? "#1a2a14" : "#141414",
              color: metric === "shortcut" ? "#6b9f3a" : "#666666",
              border: `1px solid ${metric === "shortcut" ? "#3d6620" : "#2a2a2a"}`,
              cursor: "pointer",
            }}
          >
            Shortcut %
          </button>
        </div>

        {/* Chart */}
        <div
          style={{
            background: "#0a0a0a",
            border: "1px solid #1a1a1a",
            padding: "4px",
          }}
        >
          <svg width={chartWidth} height={chartHeight} style={{ display: "block" }}>
            {/* Grid lines */}
            <g transform={`translate(${padding.left}, ${padding.top})`}>
              {yTicks.map((tick, i) => (
                <g key={i}>
                  <line
                    x1={0}
                    x2={innerWidth}
                    y1={yScale(tick)}
                    y2={yScale(tick)}
                    stroke="#1a1a1a"
                    strokeDasharray="2,2"
                  />
                  <text
                    x={-8}
                    y={yScale(tick)}
                    fill="#555555"
                    fontSize="8"
                    fontFamily="monospace"
                    textAnchor="end"
                    dominantBaseline="middle"
                  >
                    {tick.toFixed(metric === "shortcut" ? 0 : 1)}
                  </text>
                </g>
              ))}

              {/* Zero line */}
              {minY < 0 && maxY > 0 && (
                <line
                  x1={0}
                  x2={innerWidth}
                  y1={yScale(0)}
                  y2={yScale(0)}
                  stroke="#3a3a3a"
                  strokeWidth={1}
                />
              )}

              {/* Data line */}
              {displayData.length >= 2 && (
                <>
                  {/* Gradient fill under line */}
                  <defs>
                    <linearGradient id="curveGradient" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="#6b9f3a" stopOpacity="0.3" />
                      <stop offset="100%" stopColor="#6b9f3a" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path
                    d={`${pathD} L ${xScale(displayData.length - 1)} ${innerHeight} L 0 ${innerHeight} Z`}
                    fill="url(#curveGradient)"
                  />
                  <path d={pathD} fill="none" stroke="#6b9f3a" strokeWidth={1.5} />
                </>
              )}

              {/* Empty state */}
              {displayData.length < 2 && (
                <text
                  x={innerWidth / 2}
                  y={innerHeight / 2}
                  fill="#444444"
                  fontSize="10"
                  fontFamily="monospace"
                  textAnchor="middle"
                >
                  Start training to see data
                </text>
              )}
            </g>

            {/* X-axis label */}
            <text
              x={chartWidth / 2}
              y={chartHeight - 6}
              fill="#555555"
              fontSize="8"
              fontFamily="monospace"
              textAnchor="middle"
            >
              Episode
            </text>

            {/* Y-axis label */}
            <text
              x={12}
              y={chartHeight / 2}
              fill="#555555"
              fontSize="8"
              fontFamily="monospace"
              textAnchor="middle"
              transform={`rotate(-90, 12, ${chartHeight / 2})`}
            >
              {metric === "reward" ? "Reward" : "Shortcut %"}
            </text>
          </svg>
        </div>

        {/* Smoothing Toggle */}
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={!showRaw}
            onChange={(e) => setShowRaw(!e.target.checked)}
            style={{ accentColor: "#6b9f3a" }}
          />
          <span
            style={{
              fontSize: "9px",
              color: "#666666",
              fontFamily: "monospace",
              textTransform: "uppercase",
            }}
          >
            Smoothed (MA-{windowSize})
          </span>
        </label>
      </div>
    </PixelPanel>
  )
}
