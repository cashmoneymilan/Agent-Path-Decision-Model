"use client"

interface PixelToggleProps {
  checked: boolean
  onChange: (checked: boolean) => void
  label?: string
}

export function PixelToggle({ checked, onChange, label }: PixelToggleProps) {
  return (
    <div className="flex items-center justify-between">
      {label && (
        <label
          style={{
            fontSize: "9px",
            color: "#888888",
            fontFamily: "monospace",
            textTransform: "uppercase",
            letterSpacing: "0.1em",
          }}
        >
          {label}
        </label>
      )}
      <button
        onClick={() => onChange(!checked)}
        aria-pressed={checked}
        style={{
          width: "40px",
          height: "20px",
          background: checked ? "#2a4a1a" : "#141414",
          border: "2px solid #0a0a0a",
          borderTopColor: "#2a2a2a",
          borderLeftColor: "#2a2a2a",
          position: "relative",
          cursor: "pointer",
          boxShadow: "inset 1px 1px 0 rgba(255,255,255,0.03)",
        }}
      >
        {/* Track segments */}
        <div className="absolute inset-0 flex" style={{ padding: "2px" }}>
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              style={{
                flex: 1,
                background: checked && i <= 1 ? "#4a7c23" : "transparent",
                marginRight: i < 2 ? "1px" : 0,
              }}
            />
          ))}
        </div>
        {/* Knob */}
        <div
          style={{
            position: "absolute",
            top: "2px",
            left: checked ? "20px" : "2px",
            width: "14px",
            height: "14px",
            background: "#4a4a4a",
            border: "2px solid #5a5a5a",
            borderBottomColor: "#2a2a2a",
            borderRightColor: "#2a2a2a",
            transition: "left 0.15s ease",
            boxShadow: "1px 1px 0 rgba(0,0,0,0.3)",
          }}
        >
          {/* Knob highlight */}
          <div
            style={{
              position: "absolute",
              top: "1px",
              left: "1px",
              width: "2px",
              height: "2px",
              background: "#7a7a7a",
            }}
          />
        </div>
      </button>
    </div>
  )
}
