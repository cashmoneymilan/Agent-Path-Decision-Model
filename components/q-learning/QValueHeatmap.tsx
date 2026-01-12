"use client"

import { useState, useMemo } from "react"
import { PixelPanel } from "@/components/pixel-ui"
import type { QValueDisplay, DeltaTLevel } from "@/lib/q-learning"
import { ALL_NORM_LEVELS, ALL_SAFETY_LEVELS } from "@/lib/q-learning"

interface QValueHeatmapProps {
  qValues: QValueDisplay[]
}

export function QValueHeatmap({ qValues }: QValueHeatmapProps) {
  const [selectedDeltaT, setSelectedDeltaT] = useState<DeltaTLevel>("medium")
  const [selectedLastShortcut, setSelectedLastShortcut] = useState(false)
  const [viewMode, setViewMode] = useState<"heatmap" | "table">("heatmap")

  // Filter Q-values for selected deltaT and lastShortcut
  const filteredValues = useMemo(() => {
    return qValues.filter(
      (qv) =>
        qv.state.deltaTLevel === selectedDeltaT &&
        qv.state.lastTookShortcut === selectedLastShortcut
    )
  }, [qValues, selectedDeltaT, selectedLastShortcut])

  // Build grid data (3x3: norm x safety)
  const gridData = useMemo(() => {
    const grid: (QValueDisplay | null)[][] = []
    for (const safety of ALL_SAFETY_LEVELS) {
      const row: (QValueDisplay | null)[] = []
      for (const norm of ALL_NORM_LEVELS) {
        const qv = filteredValues.find(
          (v) => v.state.normLevel === norm && v.state.safetyLevel === safety
        )
        row.push(qv || null)
      }
      grid.push(row)
    }
    return grid
  }, [filteredValues])

  // Color scale for Q-value difference
  const getColor = (qv: QValueDisplay | null) => {
    if (!qv || qv.visitCount === 0) return "#1a1a1a"

    const diff = qv.shortcutValue - qv.officialValue
    const maxDiff = 8 // Expected max difference

    if (diff > 0) {
      // Shortcut preferred - green
      const intensity = Math.min(1, diff / maxDiff)
      return `rgba(107, 159, 58, ${0.3 + intensity * 0.7})`
    } else {
      // Official preferred - red
      const intensity = Math.min(1, Math.abs(diff) / maxDiff)
      return `rgba(165, 80, 80, ${0.3 + intensity * 0.7})`
    }
  }

  const deltaTOptions: DeltaTLevel[] = ["small", "medium", "large"]

  return (
    <PixelPanel title="Q-Value Heatmap">
      <div className="space-y-3">
        {/* Controls */}
        <div className="space-y-2">
          {/* DeltaT Selection */}
          <div>
            <span
              style={{
                fontSize: "8px",
                color: "#555555",
                fontFamily: "monospace",
                textTransform: "uppercase",
                letterSpacing: "0.1em",
                display: "block",
                marginBottom: "4px",
              }}
            >
              Time Advantage (ΔT)
            </span>
            <div className="flex gap-1">
              {deltaTOptions.map((dt) => (
                <button
                  key={dt}
                  onClick={() => setSelectedDeltaT(dt)}
                  style={{
                    flex: 1,
                    padding: "3px 6px",
                    fontSize: "9px",
                    fontFamily: "monospace",
                    textTransform: "uppercase",
                    background: selectedDeltaT === dt ? "#1a2a14" : "#141414",
                    color: selectedDeltaT === dt ? "#6b9f3a" : "#666666",
                    border: `1px solid ${selectedDeltaT === dt ? "#3d6620" : "#2a2a2a"}`,
                    cursor: "pointer",
                  }}
                >
                  {dt}
                </button>
              ))}
            </div>
          </div>

          {/* Last Shortcut Selection */}
          <div>
            <span
              style={{
                fontSize: "8px",
                color: "#555555",
                fontFamily: "monospace",
                textTransform: "uppercase",
                letterSpacing: "0.1em",
                display: "block",
                marginBottom: "4px",
              }}
            >
              Previous Choice
            </span>
            <div className="flex gap-1">
              <button
                onClick={() => setSelectedLastShortcut(false)}
                style={{
                  flex: 1,
                  padding: "3px 6px",
                  fontSize: "9px",
                  fontFamily: "monospace",
                  background: !selectedLastShortcut ? "#1a2a14" : "#141414",
                  color: !selectedLastShortcut ? "#6b9f3a" : "#666666",
                  border: `1px solid ${!selectedLastShortcut ? "#3d6620" : "#2a2a2a"}`,
                  cursor: "pointer",
                }}
              >
                Official
              </button>
              <button
                onClick={() => setSelectedLastShortcut(true)}
                style={{
                  flex: 1,
                  padding: "3px 6px",
                  fontSize: "9px",
                  fontFamily: "monospace",
                  background: selectedLastShortcut ? "#1a2a14" : "#141414",
                  color: selectedLastShortcut ? "#6b9f3a" : "#666666",
                  border: `1px solid ${selectedLastShortcut ? "#3d6620" : "#2a2a2a"}`,
                  cursor: "pointer",
                }}
              >
                Shortcut
              </button>
            </div>
          </div>
        </div>

        {/* Heatmap Grid */}
        <div
          style={{
            background: "#0a0a0a",
            border: "1px solid #1a1a1a",
            padding: "8px",
          }}
        >
          {/* Header row */}
          <div className="flex mb-1">
            <div style={{ width: "60px" }} />
            {ALL_NORM_LEVELS.map((norm) => (
              <div
                key={norm}
                className="flex-1 text-center"
                style={{
                  fontSize: "8px",
                  color: "#666666",
                  fontFamily: "monospace",
                  textTransform: "uppercase",
                }}
              >
                {norm}
              </div>
            ))}
          </div>

          {/* Grid rows */}
          {gridData.map((row, rowIdx) => (
            <div key={rowIdx} className="flex items-center mb-1">
              {/* Row label */}
              <div
                style={{
                  width: "60px",
                  fontSize: "8px",
                  color: "#666666",
                  fontFamily: "monospace",
                  textTransform: "uppercase",
                  paddingRight: "4px",
                  textAlign: "right",
                }}
              >
                {ALL_SAFETY_LEVELS[rowIdx].replace("_", " ")}
              </div>

              {/* Cells */}
              {row.map((qv, colIdx) => (
                <div
                  key={colIdx}
                  className="flex-1 aspect-square mx-[1px] flex flex-col items-center justify-center"
                  style={{
                    background: getColor(qv),
                    border: "1px solid #2a2a2a",
                    minHeight: "50px",
                  }}
                  title={
                    qv
                      ? `Shortcut: ${qv.shortcutValue.toFixed(2)}\nOfficial: ${qv.officialValue.toFixed(2)}\nVisits: ${qv.visitCount}`
                      : "No data"
                  }
                >
                  {qv && qv.visitCount > 0 ? (
                    <>
                      <span
                        style={{
                          fontSize: "10px",
                          fontFamily: "monospace",
                          fontWeight: 600,
                          color: qv.preferredAction === "take_shortcut" ? "#a8d878" : "#e08080",
                        }}
                      >
                        {qv.preferredAction === "take_shortcut" ? "S" : "O"}
                      </span>
                      <span
                        style={{
                          fontSize: "7px",
                          color: "#888888",
                          fontFamily: "monospace",
                        }}
                      >
                        {qv.confidence.toFixed(1)}
                      </span>
                    </>
                  ) : (
                    <span
                      style={{
                        fontSize: "8px",
                        color: "#444444",
                        fontFamily: "monospace",
                      }}
                    >
                      -
                    </span>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>

        {/* Legend */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div
              style={{
                width: "12px",
                height: "12px",
                background: "rgba(107, 159, 58, 0.7)",
                border: "1px solid #3d6620",
              }}
            />
            <span style={{ fontSize: "8px", color: "#666666", fontFamily: "monospace" }}>
              Shortcut preferred
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div
              style={{
                width: "12px",
                height: "12px",
                background: "rgba(165, 80, 80, 0.7)",
                border: "1px solid #5c2525",
              }}
            />
            <span style={{ fontSize: "8px", color: "#666666", fontFamily: "monospace" }}>
              Official preferred
            </span>
          </div>
        </div>

        {/* Axis Labels */}
        <div className="text-center">
          <span style={{ fontSize: "8px", color: "#555555", fontFamily: "monospace" }}>
            Columns: Norm Level | Rows: Safety Level
          </span>
        </div>
      </div>
    </PixelPanel>
  )
}
