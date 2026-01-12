"use client"

import { useEffect, useRef, useCallback } from "react"

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  life: number
  maxLife: number
  brightness: number
}

export function ThermalCursor() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const particlesRef = useRef<Particle[]>([])
  const mouseRef = useRef({ x: 0, y: 0, vx: 0, vy: 0 })
  const lastMouseRef = useRef({ x: 0, y: 0, time: 0 })
  const animationRef = useRef<number>(0)

  const createParticle = useCallback((x: number, y: number, vx: number, vy: number) => {
    const spread = 20
    const speedMultiplier = 0.15 + Math.random() * 0.2

    return {
      x: x + (Math.random() - 0.5) * spread,
      y: y + (Math.random() - 0.5) * spread,
      vx: vx * speedMultiplier + (Math.random() - 0.5) * 0.5,
      vy: vy * speedMultiplier + (Math.random() - 0.5) * 0.5,
      size: 60 + Math.random() * 80,
      life: 1,
      maxLife: 3 + Math.random() * 2,
      brightness: 0.5 + Math.random() * 0.3,
    }
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const resize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }
    resize()
    window.addEventListener("resize", resize)

    const handleMouseMove = (e: MouseEvent) => {
      const now = performance.now()
      const dt = Math.max(1, now - lastMouseRef.current.time)

      const vx = ((e.clientX - lastMouseRef.current.x) / dt) * 16
      const vy = ((e.clientY - lastMouseRef.current.y) / dt) * 16

      mouseRef.current.vx = mouseRef.current.vx * 0.8 + vx * 0.2
      mouseRef.current.vy = mouseRef.current.vy * 0.8 + vy * 0.2
      mouseRef.current.x = e.clientX
      mouseRef.current.y = e.clientY

      lastMouseRef.current = { x: e.clientX, y: e.clientY, time: now }

      const speed = Math.sqrt(vx * vx + vy * vy)

      if (speed > 1) {
        const spawnCount = Math.min(2, Math.ceil(speed / 5))
        for (let i = 0; i < spawnCount; i++) {
          particlesRef.current.push(createParticle(e.clientX, e.clientY, mouseRef.current.vx, mouseRef.current.vy))
        }
      }
    }

    let lastSpawnTime = 0
    const handleMouseIdle = () => {
      const now = performance.now()
      const speed = Math.sqrt(mouseRef.current.vx * mouseRef.current.vx + mouseRef.current.vy * mouseRef.current.vy)

      if (speed > 0.2 && now - lastSpawnTime > 80) {
        particlesRef.current.push(
          createParticle(
            mouseRef.current.x + mouseRef.current.vx * 3,
            mouseRef.current.y + mouseRef.current.vy * 3,
            mouseRef.current.vx * 0.8,
            mouseRef.current.vy * 0.8,
          ),
        )
        lastSpawnTime = now

        mouseRef.current.vx *= 0.95
        mouseRef.current.vy *= 0.95
      }
    }

    window.addEventListener("mousemove", handleMouseMove)

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      handleMouseIdle()

      particlesRef.current = particlesRef.current.filter((p) => {
        p.life -= 1 / 60 / p.maxLife
        if (p.life <= 0) return false

        p.x += p.vx * 0.5
        p.y += p.vy * 0.5 - 0.15

        p.vx *= 0.99
        p.vy *= 0.99

        const gradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size)

        const alpha = p.life * 0.35 * p.brightness

        gradient.addColorStop(0, `rgba(120, 160, 80, ${alpha})`)
        gradient.addColorStop(0.3, `rgba(80, 120, 50, ${alpha * 0.7})`)
        gradient.addColorStop(0.6, `rgba(50, 80, 30, ${alpha * 0.4})`)
        gradient.addColorStop(1, "transparent")

        ctx.fillStyle = gradient
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
        ctx.fill()

        return true
      })

      if (particlesRef.current.length > 40) {
        particlesRef.current = particlesRef.current.slice(-40)
      }

      animationRef.current = requestAnimationFrame(animate)
    }

    animate()

    return () => {
      window.removeEventListener("resize", resize)
      window.removeEventListener("mousemove", handleMouseMove)
      cancelAnimationFrame(animationRef.current)
    }
  }, [createParticle])

  return <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none z-0" style={{ filter: "blur(25px)" }} />
}
