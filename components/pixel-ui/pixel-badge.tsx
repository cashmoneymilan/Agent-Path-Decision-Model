"use client"

interface PixelBadgeProps {
  value: string | number
  label?: string
  variant?: "default" | "success" | "warning" | "danger"
  size?: "sm" | "md"
}

export function PixelBadge({ value, label, variant = "default", size = "md" }: PixelBadgeProps) {
  const colors = {
    default: { bg: "#1e1e1e", text: "#a0a0a0", border: "#3a3a3a" },
    success: { bg: "#1a2a14", text: "#6b9f3a", border: "#3d6620" },
    warning: { bg: "#2a2414", text: "#d4a520", border: "#8a6508" },
    danger: { bg: "#2a1a1a", text: "#a55050", border: "#5c2525" },
  }

  const sizeStyles = {
    sm: { padding: "2px 6px", fontSize: "9px" },
    md: { padding: "3px 8px", fontSize: "10px" },
  }

  const c = colors[variant]
  const s = sizeStyles[size]

  return (
    <div className="inline-flex items-center gap-1.5">
      {label && (
        <span
          className="uppercase tracking-wider"
          style={{
            fontSize: "9px",
            color: "#666666",
            fontFamily: "monospace",
          }}
        >
          {label}
        </span>
      )}
      <div
        style={{
          background: c.bg,
          color: c.text,
          border: `1px solid ${c.border}`,
          padding: s.padding,
          fontSize: s.fontSize,
          fontFamily: "monospace",
          letterSpacing: "0.05em",
          boxShadow: "inset 1px 1px 0 rgba(255,255,255,0.05)",
        }}
      >
        {value}
      </div>
    </div>
  )
}
