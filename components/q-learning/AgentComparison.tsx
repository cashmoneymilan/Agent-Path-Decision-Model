"use client"

import { PixelPanel, PixelBadge, PixelProgressBar } from "@/components/pixel-ui"
import type { EpisodeResult } from "@/types"
import type { QEpisodeResult, QState } from "@/lib/q-learning"
import { formatState } from "@/lib/q-learning"

interface AgentComparisonProps {
  utilityResult: EpisodeResult | null
  qResult: QEpisodeResult | null
  currentState: QState | null
}

export function AgentComparison({ utilityResult, qResult, currentState }: AgentComparisonProps) {
  const utilityDecision = utilityResult?.shortcutTaken
  const qDecision = qResult?.shortcutTaken
  const agreement = utilityResult && qResult ? utilityDecision === qDecision : null

  return (
    <PixelPanel title="Agent Comparison">
      <div className="space-y-3">
        {/* Current State */}
        {currentState && (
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
                marginBottom: "4px",
              }}
            >
              Current State
            </span>
            <span
              style={{
                fontSize: "9px",
                color: "#888888",
                fontFamily: "monospace",
              }}
            >
              {formatState(currentState)}
            </span>
          </div>
        )}

        {/* Side-by-side comparison */}
        <div className="grid grid-cols-2 gap-2">
          {/* Utility Model */}
          <div
            style={{
              background: "#0d0d0d",
              padding: "8px",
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
                marginBottom: "8px",
              }}
            >
              Utility Model
            </span>

            {utilityResult ? (
              <div className="space-y-2">
                {/* Decision */}
                <div
                  style={{
                    padding: "4px 8px",
                    background: utilityResult.shortcutTaken ? "#1a2a14" : "#1a1a2a",
                    border: `1px solid ${utilityResult.shortcutTaken ? "#3d6620" : "#2a2a4a"}`,
                    textAlign: "center",
                  }}
                >
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: 600,
                      fontFamily: "monospace",
                      color: utilityResult.shortcutTaken ? "#6b9f3a" : "#6b6baf",
                    }}
                  >
                    {utilityResult.shortcutTaken ? "SHORTCUT" : "OFFICIAL"}
                  </span>
                </div>

                {/* Probability */}
                <div>
                  <span
                    style={{
                      fontSize: "8px",
                      color: "#555555",
                      fontFamily: "monospace",
                    }}
                  >
                    P(shortcut)
                  </span>
                  <PixelProgressBar
                    value={utilityResult.shortcutProbability * 100}
                    segments={10}
                    variant="success"
                    size="sm"
                  />
                  <span
                    style={{
                      fontSize: "10px",
                      color: "#6b9f3a",
                      fontFamily: "monospace",
                    }}
                  >
                    {(utilityResult.shortcutProbability * 100).toFixed(1)}%
                  </span>
                </div>

                {/* Decision Drive */}
                <div className="flex justify-between items-center">
                  <span style={{ fontSize: "8px", color: "#555555", fontFamily: "monospace" }}>
                    Utility
                  </span>
                  <span
                    style={{
                      fontSize: "10px",
                      fontFamily: "monospace",
                      color: utilityResult.decisionDrive >= 0 ? "#6b9f3a" : "#a55050",
                    }}
                  >
                    {utilityResult.decisionDrive >= 0 ? "+" : ""}
                    {utilityResult.decisionDrive.toFixed(2)}
                  </span>
                </div>
              </div>
            ) : (
              <div
                style={{
                  padding: "20px",
                  textAlign: "center",
                  color: "#444444",
                  fontSize: "9px",
                  fontFamily: "monospace",
                }}
              >
                Run episode to see results
              </div>
            )}
          </div>

          {/* Q-Learning Model */}
          <div
            style={{
              background: "#0d0d0d",
              padding: "8px",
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
                marginBottom: "8px",
              }}
            >
              Q-Learning
            </span>

            {qResult ? (
              <div className="space-y-2">
                {/* Decision */}
                <div
                  style={{
                    padding: "4px 8px",
                    background: qResult.shortcutTaken ? "#1a2a14" : "#1a1a2a",
                    border: `1px solid ${qResult.shortcutTaken ? "#3d6620" : "#2a2a4a"}`,
                    textAlign: "center",
                  }}
                >
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: 600,
                      fontFamily: "monospace",
                      color: qResult.shortcutTaken ? "#6b9f3a" : "#6b6baf",
                    }}
                  >
                    {qResult.shortcutTaken ? "SHORTCUT" : "OFFICIAL"}
                  </span>
                </div>

                {/* Q-Values */}
                <div className="space-y-1">
                  <div className="flex justify-between items-center">
                    <span style={{ fontSize: "8px", color: "#555555", fontFamily: "monospace" }}>
                      Q(shortcut)
                    </span>
                    <span
                      style={{
                        fontSize: "10px",
                        fontFamily: "monospace",
                        color: "#6b9f3a",
                      }}
                    >
                      {qResult.qValueAfter.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span style={{ fontSize: "8px", color: "#555555", fontFamily: "monospace" }}>
                      Reward
                    </span>
                    <span
                      style={{
                        fontSize: "10px",
                        fontFamily: "monospace",
                        color: qResult.reward >= 0 ? "#6b9f3a" : "#a55050",
                      }}
                    >
                      {qResult.reward >= 0 ? "+" : ""}
                      {qResult.reward.toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* Exploration indicator */}
                <div className="flex items-center gap-2">
                  <div
                    style={{
                      width: "6px",
                      height: "6px",
                      borderRadius: "50%",
                      background: qResult.explorationUsed ? "#d4a520" : "#6b9f3a",
                    }}
                  />
                  <span style={{ fontSize: "8px", color: "#666666", fontFamily: "monospace" }}>
                    {qResult.explorationUsed ? "Explored" : "Exploited"}
                  </span>
                </div>
              </div>
            ) : (
              <div
                style={{
                  padding: "20px",
                  textAlign: "center",
                  color: "#444444",
                  fontSize: "9px",
                  fontFamily: "monospace",
                }}
              >
                Train agent to see results
              </div>
            )}
          </div>
        </div>

        {/* Agreement Status */}
        {agreement !== null && (
          <div
            style={{
              padding: "6px 8px",
              background: agreement ? "#1a2a14" : "#2a1a14",
              border: `1px solid ${agreement ? "#3d6620" : "#5c2020"}`,
              textAlign: "center",
            }}
          >
            <span
              style={{
                fontSize: "10px",
                fontFamily: "monospace",
                color: agreement ? "#6b9f3a" : "#d4a520",
              }}
            >
              {agreement ? "AGENTS AGREE" : "AGENTS DISAGREE"}
            </span>
          </div>
        )}
      </div>
    </PixelPanel>
  )
}
