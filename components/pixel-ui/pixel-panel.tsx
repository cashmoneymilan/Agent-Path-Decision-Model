"use client"

import { forwardRef, type ReactNode } from "react"

interface PixelPanelProps {
  children: ReactNode
  title?: string
  className?: string
  variant?: "default" | "inset" | "raised"
}

export const PixelPanel = forwardRef<HTMLDivElement, PixelPanelProps>(
  function PixelPanel({ children, title, className = "", variant = "default" }, ref) {
    return (
      <div className={`relative ${className}`} ref={ref}>
      {/* Outer frame - dark metal border */}
      <div
        className="relative"
        style={{
          background: "#1a1a1a",
          padding: "2px",
        }}
      >
        {/* Bevel highlight (top-left) */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            borderTop: "1px solid #3a3a3a",
            borderLeft: "1px solid #3a3a3a",
            borderBottom: "1px solid #0a0a0a",
            borderRight: "1px solid #0a0a0a",
          }}
        />

        {/* Inner frame */}
        <div
          className="relative"
          style={{
            background: variant === "inset" ? "#0d0d0d" : "#141414",
            border: "1px solid #0a0a0a",
          }}
        >
          {/* Inner highlight */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              borderTop: "1px solid #2a2a2a",
              borderLeft: "1px solid #2a2a2a",
            }}
          />

          {/* Subtle noise texture overlay */}
          <div
            className="absolute inset-0 pointer-events-none opacity-[0.03]"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
            }}
          />

          {/* Content */}
          <div className="relative p-3">
            {title && (
              <div
                className="text-[10px] uppercase tracking-[0.15em] mb-2 pb-1.5"
                style={{
                  color: "#6b9f3a",
                  borderBottom: "1px solid #2a2a2a",
                  fontFamily: "monospace",
                }}
              >
                {title}
              </div>
            )}
            {children}
          </div>
        </div>
      </div>
    </div>
    )
  }
)
