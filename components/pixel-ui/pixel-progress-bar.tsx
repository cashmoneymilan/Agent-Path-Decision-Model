"use client"

interface PixelProgressBarProps {
  value: number
  max?: number
  segments?: number
  variant?: "default" | "success" | "warning" | "danger"
  showValue?: boolean
  label?: string
  size?: "sm" | "md"
}

export function PixelProgressBar({
  value,
  max = 100,
  segments = 10,
  variant = "default",
  showValue = false,
  label,
  size = "md",
}: PixelProgressBarProps) {
  const percentage = Math.min(100, Math.max(0, (value / max) * 100))
  const filledSegments = Math.round((percentage / 100) * segments)

  const colors = {
    default: { filled: "#4a7c23", empty: "#1a1a1a", glow: "#6b9f3a" },
    success: { filled: "#4a7c23", empty: "#1a1a1a", glow: "#6b9f3a" },
    warning: { filled: "#b5890a", empty: "#1a1a1a", glow: "#d4a520" },
    danger: { filled: "#8b3a3a", empty: "#1a1a1a", glow: "#a55050" },
  }

  const c = colors[variant]
  const barHeight = size === "sm" ? "8px" : "12px"

  return (
    <div className="w-full">
      {label && (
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
            {label}
          </span>
          {showValue && (
            <span
              style={{
                fontSize: "10px",
                color: c.glow,
                fontFamily: "monospace",
              }}
            >
              {value.toFixed(1)}
            </span>
          )}
        </div>
      )}

      {/* Bar container with beveled frame */}
      <div
        style={{
          background: "#0d0d0d",
          padding: "2px",
          border: "1px solid #0a0a0a",
          boxShadow: "inset 1px 1px 0 #2a2a2a",
        }}
      >
        {/* Segments container */}
        <div className="flex gap-[1px]" style={{ height: barHeight }}>
          {Array.from({ length: segments }).map((_, i) => (
            <div
              key={i}
              className="flex-1 transition-colors duration-150"
              style={{
                background: i < filledSegments ? c.filled : c.empty,
                boxShadow:
                  i < filledSegments
                    ? `inset 0 1px 0 ${c.glow}40, inset 0 -1px 0 rgba(0,0,0,0.3)`
                    : "inset 0 1px 0 rgba(255,255,255,0.03)",
              }}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
