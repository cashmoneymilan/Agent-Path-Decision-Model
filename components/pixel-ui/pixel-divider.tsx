"use client"

interface PixelDividerProps {
  className?: string
  variant?: "solid" | "dashed" | "dotted"
  spacing?: "sm" | "md" | "lg"
}

const spacingClasses = {
  sm: "py-1",
  md: "py-2",
  lg: "py-3",
}

export function PixelDivider({ className = "", variant = "solid", spacing = "md" }: PixelDividerProps) {
  const py = spacingClasses[spacing]

  if (variant === "dotted") {
    return (
      <div className={`flex items-center justify-center gap-1 ${py} ${className}`}>
        {Array.from({ length: 20 }).map((_, i) => (
          <div key={i} className="w-1 h-1" style={{ background: "#2a2a2a" }} />
        ))}
      </div>
    )
  }

  if (variant === "dashed") {
    return (
      <div className={`flex items-center gap-1 ${py} ${className}`}>
        {Array.from({ length: 10 }).map((_, i) => (
          <div key={i} className="flex-1 h-[1px]" style={{ background: "#2a2a2a" }} />
        ))}
      </div>
    )
  }

  return (
    <div className={`relative ${py} ${className}`}>
      <div className="h-[1px] w-full" style={{ background: "#1a1a1a" }} />
      <div
        className="absolute top-1/2 left-0 right-0 h-[1px]"
        style={{
          background: "linear-gradient(to right, transparent, #2a2a2a 20%, #2a2a2a 80%, transparent)",
          transform: "translateY(1px)",
        }}
      />
    </div>
  )
}
