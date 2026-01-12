"use client"

import type { ReactNode, ButtonHTMLAttributes } from "react"

interface PixelButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode
  variant?: "primary" | "secondary" | "danger"
  size?: "sm" | "md" | "lg"
}

export function PixelButton({
  children,
  variant = "primary",
  size = "md",
  className = "",
  disabled,
  ...props
}: PixelButtonProps) {
  const colors = {
    primary: {
      bg: "#3d6620",
      bgHover: "#4a7c23",
      highlight: "#6b9f3a",
      shadow: "#1a2a10",
      text: "#e5e5e5",
    },
    secondary: {
      bg: "#2a2a2a",
      bgHover: "#3a3a3a",
      highlight: "#4a4a4a",
      shadow: "#1a1a1a",
      text: "#a0a0a0",
    },
    danger: {
      bg: "#5c2525",
      bgHover: "#6b3030",
      highlight: "#8b3a3a",
      shadow: "#3a1515",
      text: "#e5e5e5",
    },
  }

  const sizes = {
    sm: { padding: "4px 8px", fontSize: "9px", height: "24px" },
    md: { padding: "6px 12px", fontSize: "10px", height: "32px" },
    lg: { padding: "8px 16px", fontSize: "11px", height: "40px" },
  }

  const c = colors[variant]
  const s = sizes[size]

  return (
    <button
      className={`
        relative group cursor-pointer select-none
        active:translate-y-[1px]
        disabled:opacity-50 disabled:cursor-not-allowed disabled:active:translate-y-0
        transition-transform duration-75
        ${className}
      `}
      disabled={disabled}
      style={{
        fontFamily: "monospace",
        textTransform: "uppercase",
        letterSpacing: "0.1em",
        fontSize: s.fontSize,
        height: s.height,
        padding: s.padding,
      }}
      {...props}
    >
      {/* Shadow layer (3D effect) */}
      <div
        className="absolute inset-0 translate-y-[2px] group-active:translate-y-[1px]"
        style={{
          background: c.shadow,
          border: "1px solid #0a0a0a",
        }}
      />

      {/* Main button face */}
      <div
        className="relative h-full flex items-center justify-center gap-2 group-hover:brightness-110 transition-all"
        style={{
          background: c.bg,
          color: c.text,
          borderTop: `1px solid ${c.highlight}`,
          borderLeft: `1px solid ${c.highlight}`,
          borderBottom: `1px solid ${c.shadow}`,
          borderRight: `1px solid ${c.shadow}`,
        }}
      >
        {children}
      </div>
    </button>
  )
}
