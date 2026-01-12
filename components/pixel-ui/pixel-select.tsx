"use client"

import { useState, useRef, useEffect } from "react"
import { ChevronDown } from "lucide-react"

interface PixelSelectOption {
  value: string
  label: string
}

interface PixelSelectProps {
  value: string
  onChange: (value: string) => void
  options: PixelSelectOption[]
  label?: string
}

export function PixelSelect({ value, onChange, options, label }: PixelSelectProps) {
  const [isOpen, setIsOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const selectedOption = options.find((opt) => opt.value === value)

  return (
    <div className="space-y-1.5">
      {label && (
        <label
          style={{
            display: "block",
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
      <div ref={ref} className="relative">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="w-full flex items-center justify-between gap-2"
          style={{
            height: "28px",
            padding: "0 8px",
            background: "#141414",
            border: "2px solid #0a0a0a",
            borderTopColor: "#2a2a2a",
            borderLeftColor: "#2a2a2a",
            color: "#c0c0c0",
            fontFamily: "monospace",
            fontSize: "11px",
            cursor: "pointer",
            boxShadow: "inset 1px 1px 0 rgba(255,255,255,0.03), inset -1px -1px 0 rgba(0,0,0,0.3)",
          }}
        >
          <span>{selectedOption?.label || "Select..."}</span>
          <ChevronDown
            className="w-3 h-3 transition-transform"
            style={{
              color: "#666666",
              transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
            }}
          />
        </button>

        {isOpen && (
          <div
            className="absolute z-50 w-full mt-1"
            style={{
              background: "#141414",
              border: "2px solid #0a0a0a",
              borderTopColor: "#3a3a3a",
              borderLeftColor: "#3a3a3a",
              boxShadow: "4px 4px 0 rgba(0,0,0,0.5)",
            }}
          >
            {options.map((option) => (
              <button
                key={option.value}
                onClick={() => {
                  onChange(option.value)
                  setIsOpen(false)
                }}
                className="w-full text-left"
                style={{
                  padding: "6px 8px",
                  background: option.value === value ? "#2a3a1a" : "transparent",
                  color: option.value === value ? "#8fb340" : "#a0a0a0",
                  fontFamily: "monospace",
                  fontSize: "11px",
                  cursor: "pointer",
                  borderBottom: "1px solid #1a1a1a",
                }}
                onMouseEnter={(e) => {
                  if (option.value !== value) {
                    e.currentTarget.style.background = "#1e1e1e"
                  }
                }}
                onMouseLeave={(e) => {
                  if (option.value !== value) {
                    e.currentTarget.style.background = "transparent"
                  }
                }}
              >
                {option.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
