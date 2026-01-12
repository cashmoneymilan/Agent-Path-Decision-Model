"use client"

import type React from "react"

import { useCallback, useRef, useState } from "react"

interface PixelMinimapSliderProps {
  label: string
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  step?: number
}

export function PixelMinimapSlider({ label, value, onChange, min = 0, max = 1, step = 0.01 }: PixelMinimapSliderProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [isHovered, setIsHovered] = useState(false)
  const trackRef = useRef<HTMLDivElement>(null)

  const percentage = Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100))
  const segmentCount = 12
  const filledSegments = Math.min(segmentCount, Math.round((percentage / 100) * segmentCount))

  const updateValue = useCallback(
    (e: React.MouseEvent | MouseEvent) => {
      if (!trackRef.current) return
      const rect = trackRef.current.getBoundingClientRect()
      const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width))
      const newPercentage = x / rect.width
      const newValue = min + newPercentage * (max - min)
      const steppedValue = Math.round(newValue / step) * step
      onChange(Math.max(min, Math.min(max, steppedValue)))
    },
    [min, max, step, onChange],
  )

  const handleTrackMouseDown = useCallback(
    (e: React.MouseEvent) => {
      setIsDragging(true)
      updateValue(e)
      const onMove = (e: MouseEvent) => updateValue(e)
      const onUp = () => {
        setIsDragging(false)
        window.removeEventListener("mousemove", onMove)
        window.removeEventListener("mouseup", onUp)
      }
      window.addEventListener("mousemove", onMove)
      window.addEventListener("mouseup", onUp)
    },
    [updateValue],
  )

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault()
      onChange(Math.max(min, value - step * 10))
    } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault()
      onChange(Math.min(max, value + step * 10))
    }
  }

  return (
    <div className="space-y-1">
      <span
        className="block text-[10px] uppercase tracking-widest"
        style={{
          color: "#7a7a7a",
          fontFamily: '"Press Start 2P", monospace',
          fontSize: "8px",
          textShadow: "1px 1px 0 #000",
          letterSpacing: "0.1em",
        }}
      >
        {label}
      </span>

      <div className="flex items-center gap-2">
        <div
          ref={trackRef}
          className="flex-1 relative h-[18px] cursor-pointer select-none"
          onMouseDown={handleTrackMouseDown}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          role="slider"
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={value}
          aria-label={label}
          tabIndex={0}
          onKeyDown={handleKeyDown}
        >
          {/* Outer frame - dark metal look */}
          <div
            className="absolute inset-0 transition-shadow duration-150"
            style={{
              background: "#252525",
              borderTop: "2px solid #3a3a3a",
              borderLeft: "2px solid #3a3a3a",
              borderBottom: "2px solid #0f0f0f",
              borderRight: "2px solid #0f0f0f",
              boxShadow: isHovered
                ? "0 0 8px rgba(107, 142, 35, 0.25), inset 0 0 1px rgba(0,0,0,0.5)"
                : "inset 0 0 1px rgba(0,0,0,0.5)",
            }}
          >
            {/* Inner recessed track */}
            <div
              className="absolute inset-[2px] flex items-center"
              style={{
                background: "#0a0a0a",
                borderTop: "1px solid #000",
                borderLeft: "1px solid #000",
                borderBottom: "1px solid #1a1a1a",
                borderRight: "1px solid #1a1a1a",
              }}
            >
              <div className="flex-1 h-full flex items-center px-[1px] gap-[1px]">
                {Array.from({ length: segmentCount }).map((_, i) => {
                  const isFilled = i < filledSegments
                  return (
                    <div
                      key={i}
                      className="flex-1 h-[8px] relative"
                      style={{
                        background: isFilled
                          ? "linear-gradient(180deg, #7da352 0%, #5a7d3a 40%, #4a6830 100%)"
                          : "#0f0f0f",
                        borderTop: isFilled ? "1px solid #9fc06a" : "none",
                        borderLeft: isFilled && i === 0 ? "1px solid #8ab050" : "none",
                        boxShadow: isFilled
                          ? "inset 0 -1px 0 #3a5425, inset 1px 0 0 rgba(255,255,255,0.05)"
                          : "inset 0 1px 1px rgba(0,0,0,0.3)",
                      }}
                    >
                      {i % 3 === 2 && !isFilled && (
                        <div
                          className="absolute right-0 top-1/2 -translate-y-1/2 w-[1px] h-[4px]"
                          style={{ background: "#1a1a1a" }}
                        />
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          <div
            className="absolute top-1/2 w-[10px] h-[20px] -translate-x-1/2 z-10 transition-transform duration-75"
            style={{
              left: `${percentage}%`,
              transform: `translateX(-50%) translateY(-50%) ${isDragging ? "scale(0.95)" : "scale(1)"}`,
              background: "linear-gradient(180deg, #5a5a5a 0%, #404040 30%, #353535 100%)",
              borderTop: "2px solid #757575",
              borderLeft: "2px solid #656565",
              borderBottom: "2px solid #1a1a1a",
              borderRight: "2px solid #252525",
              boxShadow: isDragging ? "inset 0 1px 2px rgba(0,0,0,0.4)" : "1px 2px 3px rgba(0,0,0,0.6)",
            }}
          >
            <div className="absolute top-[1px] left-[1px] w-[2px] h-[2px]" style={{ background: "#909090" }} />
            <div className="absolute top-[1px] left-[3px] w-[1px] h-[1px]" style={{ background: "#808080" }} />
            <div className="absolute bottom-[1px] right-[1px] w-[2px] h-[2px]" style={{ background: "#151515" }} />
            {/* Center grip line */}
            <div
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[2px] h-[6px]"
              style={{
                background: "linear-gradient(180deg, #555 0%, #333 100%)",
                boxShadow: "1px 0 0 #222",
              }}
            />
          </div>

          <input
            type="range"
            min={min}
            max={max}
            step={step}
            value={value}
            onChange={(e) => onChange(Number.parseFloat(e.target.value))}
            className="sr-only"
          />
        </div>

        <div
          className="w-[48px] h-[18px] flex items-center justify-center"
          style={{
            background: "#0a0a0a",
            borderTop: "1px solid #000",
            borderLeft: "1px solid #000",
            borderBottom: "1px solid #252525",
            borderRight: "1px solid #252525",
            boxShadow: "inset 0 1px 3px rgba(0,0,0,0.6)",
          }}
        >
          <span
            style={{
              color: "#8fb860",
              fontFamily: "monospace",
              fontSize: "11px",
              fontWeight: 600,
              textShadow: "0 0 6px rgba(143, 184, 96, 0.5), 0 0 2px rgba(143, 184, 96, 0.3)",
              letterSpacing: "-0.5px",
            }}
          >
            {value.toFixed(2)}
          </span>
        </div>
      </div>
    </div>
  )
}
