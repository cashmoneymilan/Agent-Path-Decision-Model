"use client"

import { memo } from "react"
import { Footprints } from "lucide-react"
import { PixelPanel, PixelBadge, PixelProgressBar, PixelDivider } from "@/components/pixel-ui"
import type { EpisodeResult, AgentState } from "@/types"

interface DecisionPanelProps {
  result: EpisodeResult | null
  agent: AgentState
  isLoading?: boolean
}

export const DecisionPanel = memo(function DecisionPanel({ result, agent, isLoading = false }: DecisionPanelProps) {
  if (!result) {
    return (
      <div className="space-y-3">
        <PixelPanel title="Episode Summary">
          <div className="flex flex-col items-center justify-center gap-3 py-6">
            <div className="relative">
              <Footprints className="w-10 h-10" style={{ color: "#2a2a2a" }} />
              {/* Animated pulse ring */}
              <div
                className="absolute inset-0 rounded-full animate-ping"
                style={{
                  background: "radial-gradient(circle, rgba(107,159,58,0.2) 0%, transparent 70%)",
                  animationDuration: "2s",
                }}
              />
            </div>
            <p className="text-center text-[10px]" style={{ color: "#444444", fontFamily: "monospace" }}>
              AWAITING SIMULATION
            </p>
            <p className="text-center text-[8px]" style={{ color: "#333333", fontFamily: "monospace" }}>
              Click "Run Episode" to begin
            </p>
          </div>
        </PixelPanel>

        {/* Placeholder panels showing what will appear */}
        <PixelPanel title="Time Analysis" variant="inset">
          <div className="space-y-2 opacity-30">
            <div className="flex justify-between items-center">
              <span style={{ fontSize: "9px", color: "#444", fontFamily: "monospace" }}>PERCEIVED ΔT</span>
              <span style={{ fontSize: "9px", color: "#333", fontFamily: "monospace" }}>--</span>
            </div>
            <div className="flex justify-between items-center">
              <span style={{ fontSize: "9px", color: "#444", fontFamily: "monospace" }}>ACTUAL ΔT</span>
              <span style={{ fontSize: "9px", color: "#333", fontFamily: "monospace" }}>--</span>
            </div>
            <div className="flex justify-between items-center">
              <span style={{ fontSize: "9px", color: "#444", fontFamily: "monospace" }}>PATH LENGTH</span>
              <span style={{ fontSize: "9px", color: "#333", fontFamily: "monospace" }}>--</span>
            </div>
          </div>
        </PixelPanel>

        <PixelPanel title="Decision Components" variant="inset">
          <div className="space-y-2 opacity-30">
            <div className="h-4 bg-zinc-800/50 rounded" />
            <div className="h-4 bg-zinc-800/50 rounded" />
            <div className="h-4 bg-zinc-800/50 rounded" />
            <div className="h-4 bg-zinc-800/50 rounded" />
          </div>
        </PixelPanel>
      </div>
    )
  }

  const timeContribution = agent.kappa * result.perceivedDeltaT
  const normContribution = agent.eta * result.normWeight
  const safetyContribution = agent.rho * result.safetyWeight
  const maxVal = Math.max(timeContribution, normContribution, safetyContribution, result.habitBoost, 0.5)

  return (
    <div className="space-y-3">
      {/* Episode Summary */}
      <PixelPanel title="Episode Summary">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span style={{ fontSize: "9px", color: "#666666", fontFamily: "monospace", textTransform: "uppercase" }}>
              Decision
            </span>
            <PixelBadge
              value={result.shortcutTaken ? "SHORTCUT" : "OFFICIAL"}
              variant={result.shortcutTaken ? "success" : "default"}
            />
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <span style={{ fontSize: "9px", color: "#666666", fontFamily: "monospace" }}>SHORTCUT PROBABILITY</span>
              <span style={{ fontSize: "10px", color: "#6b9f3a", fontFamily: "monospace" }}>
                {(result.shortcutProbability * 100).toFixed(1)}%
              </span>
            </div>
            <PixelProgressBar value={result.shortcutProbability * 100} max={100} segments={12} variant="success" />
          </div>
        </div>
      </PixelPanel>

      {/* Time Analysis */}
      <PixelPanel title="Time Analysis">
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <span style={{ fontSize: "9px", color: "#666666", fontFamily: "monospace" }}>PERCEIVED ΔT</span>
            <PixelBadge value={`${result.perceivedDeltaT.toFixed(1)} steps`} size="sm" />
          </div>
          <div className="flex justify-between items-center">
            <span style={{ fontSize: "9px", color: "#666666", fontFamily: "monospace" }}>ACTUAL ΔT</span>
            <PixelBadge value={`${result.actualDeltaT} steps`} size="sm" variant="success" />
          </div>
          <div className="flex justify-between items-center">
            <span style={{ fontSize: "9px", color: "#666666", fontFamily: "monospace" }}>PATH LENGTH</span>
            <PixelBadge value={`${result.path.length} steps`} size="sm" />
          </div>
        </div>
      </PixelPanel>

      {/* Decision Components */}
      <PixelPanel title="Decision Components">
        <div className="space-y-3">
          {/* Legend */}
          <div className="flex justify-between items-center" style={{ marginBottom: "4px" }}>
            <span style={{ fontSize: "7px", color: "#444444", fontFamily: "monospace", textTransform: "uppercase" }}>
              Bar = relative weight
            </span>
            <span style={{ fontSize: "7px", color: "#444444", fontFamily: "monospace", textTransform: "uppercase" }}>
              [abs] = raw value
            </span>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <span style={{ fontSize: "9px", color: "#666666", fontFamily: "monospace" }}>κ × ΔT (TIME)</span>
              <div className="flex items-center gap-2">
                <span style={{ fontSize: "8px", color: "#555555", fontFamily: "monospace", padding: "1px 4px", background: "#1a1a1a", border: "1px solid #2a2a2a" }}>
                  abs:{timeContribution.toFixed(1)}
                </span>
                <span style={{ fontSize: "10px", color: "#6b9f3a", fontFamily: "monospace" }}>
                  +{timeContribution.toFixed(2)}
                </span>
              </div>
            </div>
            <PixelProgressBar value={(timeContribution / maxVal) * 100} segments={10} variant="success" size="sm" />
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <span style={{ fontSize: "9px", color: "#666666", fontFamily: "monospace" }}>η × NORM (RULES)</span>
              <div className="flex items-center gap-2">
                <span style={{ fontSize: "8px", color: "#555555", fontFamily: "monospace", padding: "1px 4px", background: "#1a1a1a", border: "1px solid #2a2a2a" }}>
                  abs:{normContribution.toFixed(2)}
                </span>
                <span style={{ fontSize: "10px", color: "#a55050", fontFamily: "monospace" }}>
                  −{normContribution.toFixed(2)}
                </span>
              </div>
            </div>
            <PixelProgressBar value={(normContribution / maxVal) * 100} segments={10} variant="danger" size="sm" />
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <span style={{ fontSize: "9px", color: "#666666", fontFamily: "monospace" }}>ρ × SAFETY (RISK)</span>
              <div className="flex items-center gap-2">
                <span style={{ fontSize: "8px", color: "#555555", fontFamily: "monospace", padding: "1px 4px", background: "#1a1a1a", border: "1px solid #2a2a2a" }}>
                  abs:{safetyContribution.toFixed(2)}
                </span>
                <span style={{ fontSize: "10px", color: "#d4a520", fontFamily: "monospace" }}>
                  −{safetyContribution.toFixed(2)}
                </span>
              </div>
            </div>
            <PixelProgressBar value={(safetyContribution / maxVal) * 100} segments={10} variant="warning" size="sm" />
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <span style={{ fontSize: "9px", color: "#666666", fontFamily: "monospace" }}>HABIT BOOST</span>
              <div className="flex items-center gap-2">
                <span style={{ fontSize: "8px", color: "#555555", fontFamily: "monospace", padding: "1px 4px", background: "#1a1a1a", border: "1px solid #2a2a2a" }}>
                  abs:{result.habitBoost.toFixed(2)}
                </span>
                <span style={{ fontSize: "10px", color: "#a0a0a0", fontFamily: "monospace" }}>
                  +{result.habitBoost.toFixed(2)}
                </span>
              </div>
            </div>
            <PixelProgressBar value={(result.habitBoost / maxVal) * 100} segments={10} size="sm" />
          </div>

          <PixelDivider variant="dashed" />

          <div className="flex justify-between items-center pt-1">
            <span
              style={{
                fontSize: "10px",
                color: "#6b9f3a",
                fontFamily: "monospace",
                textTransform: "uppercase",
                fontWeight: "bold",
              }}
            >
              Net Decision Drive
            </span>
            <PixelBadge
              value={`${result.decisionDrive > 0 ? "+" : ""}${result.decisionDrive.toFixed(2)}`}
              variant={result.decisionDrive > 0 ? "success" : "danger"}
            />
          </div>
          <PixelProgressBar
            value={50 + (result.decisionDrive / 4) * 50}
            segments={12}
            variant={result.decisionDrive > 0 ? "success" : "danger"}
          />
        </div>
      </PixelPanel>

      {/* Perception Note */}
      {agent.noisyPerception && (
        <PixelPanel variant="inset">
          <div className="flex items-center gap-2">
            <span style={{ color: "#d4a520", fontSize: "12px" }}>⚠</span>
            <span style={{ fontSize: "9px", color: "#666666", fontFamily: "monospace" }}>
              NOISY PERCEPTION — AGENT MAY MISPERCEIVE
            </span>
          </div>
        </PixelPanel>
      )}
    </div>
  )
})
