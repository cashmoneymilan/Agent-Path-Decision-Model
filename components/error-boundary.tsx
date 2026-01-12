"use client"

import { Component, type ReactNode } from "react"
import { PixelPanel, PixelButton } from "./pixel-ui"

interface ErrorBoundaryProps {
  children: ReactNode
  fallback?: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
  error: Error | null
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error }
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null })
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback
      }

      return (
        <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center p-4">
          <PixelPanel title="Simulation Error">
            <div className="space-y-4 text-center">
              <p
                style={{
                  fontSize: "11px",
                  color: "#ff6060",
                  fontFamily: "monospace",
                }}
              >
                Something went wrong with the simulation.
              </p>
              <p
                style={{
                  fontSize: "9px",
                  color: "#666666",
                  fontFamily: "monospace",
                }}
              >
                {this.state.error?.message || "Unknown error"}
              </p>
              <PixelButton onClick={this.handleReset} variant="primary">
                Try Again
              </PixelButton>
            </div>
          </PixelPanel>
        </div>
      )
    }

    return this.props.children
  }
}
