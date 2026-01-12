"use client"

import { useState } from "react"
import { ChevronDown, ChevronRight, X } from "lucide-react"
import { HELP_SECTIONS, type HelpSection } from "@/lib/help-content"

interface HelpAccordionProps {
  isOpen: boolean
  onClose: () => void
}

function AccordionSection({ section, isExpanded, onToggle }: {
  section: HelpSection
  isExpanded: boolean
  onToggle: () => void
}) {
  const [expandedSubs, setExpandedSubs] = useState<string[]>([])

  const toggleSub = (title: string) => {
    setExpandedSubs((prev) =>
      prev.includes(title) ? prev.filter((t) => t !== title) : [...prev, title]
    )
  }

  return (
    <div
      style={{
        background: "#111111",
        border: `2px solid ${isExpanded ? "#2a3a20" : "#1a1a1a"}`,
        borderRadius: "2px",
      }}
    >
      {/* Section Header */}
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between"
        style={{
          padding: "12px 14px",
          background: isExpanded ? "#151a12" : "transparent",
          border: "none",
          cursor: "pointer",
        }}
      >
        <span
          style={{
            fontSize: "12px",
            fontWeight: isExpanded ? 600 : 400,
            color: isExpanded ? "#6b9f3a" : "#999999",
            fontFamily: "monospace",
            textTransform: "uppercase",
            letterSpacing: "0.05em",
          }}
        >
          {section.title}
        </span>
        {isExpanded ? (
          <ChevronDown className="w-4 h-4" style={{ color: "#6b9f3a" }} />
        ) : (
          <ChevronRight className="w-4 h-4" style={{ color: "#666666" }} />
        )}
      </button>

      {/* Section Content */}
      {isExpanded && (
        <div style={{ padding: "8px 14px 14px 14px" }}>
          <p
            style={{
              fontSize: "12px",
              color: "#bbbbbb",
              fontFamily: "monospace",
              lineHeight: 1.7,
              whiteSpace: "pre-wrap",
              marginBottom: section.subsections?.length ? "12px" : "0",
            }}
          >
            {section.content}
          </p>

          {/* Subsections */}
          {section.subsections?.map((sub) => (
            <div
              key={sub.title}
              style={{
                background: "#0d0d0d",
                border: "1px solid #1a1a1a",
                marginTop: "8px",
                borderRadius: "2px",
              }}
            >
              <button
                onClick={() => toggleSub(sub.title)}
                className="w-full flex items-center justify-between"
                style={{
                  padding: "10px 12px",
                  background: expandedSubs.includes(sub.title) ? "#0f110f" : "transparent",
                  border: "none",
                  cursor: "pointer",
                }}
              >
                <span
                  style={{
                    fontSize: "11px",
                    color: expandedSubs.includes(sub.title) ? "#8ab85a" : "#888888",
                    fontFamily: "monospace",
                    textTransform: "uppercase",
                    letterSpacing: "0.03em",
                  }}
                >
                  {sub.title}
                </span>
                {expandedSubs.includes(sub.title) ? (
                  <ChevronDown className="w-3 h-3" style={{ color: "#6b9f3a" }} />
                ) : (
                  <ChevronRight className="w-3 h-3" style={{ color: "#555555" }} />
                )}
              </button>
              {expandedSubs.includes(sub.title) && (
                <div style={{ padding: "0 12px 12px 12px" }}>
                  <p
                    style={{
                      fontSize: "11px",
                      color: "#999999",
                      fontFamily: "monospace",
                      lineHeight: 1.6,
                      whiteSpace: "pre-wrap",
                    }}
                  >
                    {sub.content}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export function HelpAccordion({ isOpen, onClose }: HelpAccordionProps) {
  const [expandedSection, setExpandedSection] = useState<string | null>("overview")

  if (!isOpen) return null

  const toggleSection = (id: string) => {
    setExpandedSection((prev) => (prev === id ? null : id))
  }

  return (
    <div
      style={{
        background: "#0a0a0a",
        borderBottom: "2px solid #1a1a1a",
        padding: "16px",
        marginBottom: "16px",
      }}
    >
      {/* Header */}
      <div
        className="flex justify-between items-center"
        style={{ marginBottom: "16px" }}
      >
        <h2
          style={{
            fontSize: "13px",
            color: "#6b9f3a",
            fontFamily: "monospace",
            textTransform: "uppercase",
            letterSpacing: "0.1em",
            margin: 0,
          }}
        >
          Quick Reference Guide
        </h2>
        <button
          onClick={onClose}
          style={{
            background: "#141414",
            border: "1px solid #2a2a2a",
            padding: "6px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: "2px",
          }}
        >
          <X className="w-4 h-4" style={{ color: "#888888" }} />
        </button>
      </div>

      {/* Accordion Sections - responsive grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {HELP_SECTIONS.map((section) => (
          <AccordionSection
            key={section.id}
            section={section}
            isExpanded={expandedSection === section.id}
            onToggle={() => toggleSection(section.id)}
          />
        ))}
      </div>
    </div>
  )
}
