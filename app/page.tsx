"use client"

import { useEffect, useReducer, useRef, useState, type PointerEvent, type KeyboardEvent } from "react"
import {
  Pause,
  Play,
  RotateCcw,
  Undo2,
  Search,
  Route,
  Fence,
  TreePine,
  Waves,
  Flag,
  LogIn,
  Signpost,
  Eraser,
  Github,
  FlaskConical,
  SlidersHorizontal,
  ChevronDown,
  Check,
  Footprints,
} from "lucide-react"
import { PixelButton, PixelProgressBar } from "@/components/pixel-ui"
import { Session, stroke, gap, center, type Brush } from "@/lib/session"
import {
  col,
  row,
  tile,
  HZ,
  SIZE,
  gates,
  indices,
  lawn,
  type MapName,
  type Settings,
  type Timing,
} from "@/lib/park"
import { renderer, position, W, H } from "@/lib/paint"
import "./park.css"

const brushes = [
  ["inspect", "Inspect", Search, "Pick a walker to see their route and preferences."],
  ["fence", "Fence", Fence, "Drag across the trail to block it. Erase a section to open a gap."],
  ["path", "Path", Route, "Draw pavement over a trail to make the route permanent."],
  ["sign", "Sign", Signpost, "Place a keep-off sign. It discourages grass use, especially nearby."],
  ["tree", "Tree", TreePine, "Plant trees to block a route."],
  ["water", "Water", Waves, "Paint a pond. Walkers must go around the water."],
  ["start", "Entry", LogIn, "Place an entrance or drag an existing blue flag to move it."],
  ["goal", "Goal", Flag, "Place a destination or drag an existing gold flag to move it."],
  ["grass", "Erase", Eraser, "Restore grass or remove a gate. Drag to clear several tiles."],
] as const
const places: Record<MapName, [string, string]> = {
  fence: ["The fence", "Pinewood Nature Reserve"],
  lawn: ["The lawn", "Pinewood Nature Reserve"],
  campus: ["Campus", "Maple Grove Commons"],
  blank: ["Blank map", "Your park"],
}
const timings: Record<Timing, string> = { early: "At the start", late: "After 50", never: "No sign" }
const sliders: [keyof Settings, string][] = [
  ["pressure", "Time pressure"],
  ["rules", "Rule sensitivity"],
  ["risk", "Risk aversion"],
  ["habit", "Follow trails"],
  ["growth", "Grass regrowth"],
  ["interval", "Arrival interval"],
]
const scenarios = Object.keys(places) as MapName[]
const clamp = (n: number) => Math.max(0, Math.min(SIZE - 1, n))
const coord = (i: number) => [col(i) + 1, row(i) + 1].join(", ")

export default function Sandbox() {
  const [s] = useState(() => new Session())
  const [, update] = useReducer((n) => n + 1, 0)
  const canvas = useRef<HTMLCanvasElement>(null)
  const drag = useRef<{ last: number; group: number; gate?: number; pointer: number } | null>(null)
  const draw = useRef<ReturnType<typeof renderer> | null>(null)
  const refresh = () => {
    draw.current?.(s.park, s.hover, s.selected, s.reduced, s.heat)
    update()
  }

  useEffect(() => {
    const paint = renderer(canvas.current!)
    draw.current = paint
    const motion = matchMedia("(prefers-reduced-motion: reduce)")
    const adapt = () => {
      s.reduced = motion.matches
      if (s.reduced) s.playing = false
      paint(s.park, s.hover, s.selected, s.reduced, s.heat)
      update()
    }
    adapt()
    motion.addEventListener("change", adapt)
    let frame = 0,
      previous = performance.now(),
      fraction = 0,
      lastUI = 0
    const render = (now: number) => {
      const elapsed = Math.min(150, now - previous)
      previous = now
      if (s.playing && !document.hidden && (s.park.ready || s.park.crowd.length || s.pending)) {
        fraction += (Math.max(0, elapsed) * s.speed * HZ) / 1000
        const ticks = Math.floor(fraction)
        if (ticks) {
          fraction -= ticks
          s.forward(ticks)
          paint(s.park, s.hover, s.selected, s.reduced, s.heat)
          if (now - lastUI > 100 || s.park.done || !s.park.ready) {
            lastUI = now
            update()
          }
        }
      }
      frame = requestAnimationFrame(render)
    }
    frame = requestAnimationFrame(render)
    return () => {
      cancelAnimationFrame(frame)
      motion.removeEventListener("change", adapt)
      draw.current = null
    }
  }, [s])

  const p = s.park
  const tool = brushes.find((b) => b[0] === s.brush)!
  const toggle = () => {
    if (s.park.done) {
      s.repeat()
      s.playing = true
    } else s.playing = !s.playing
    refresh()
  }
  function choose(b: Brush) {
    s.brush = b
    s.selected = 0
    s.notice = ""
    refresh()
  }
  function inspect(i: number, px?: number, py?: number) {
    let nearest = 0,
      best = Infinity
    for (const w of s.park.crowd) {
      const { x, y } = position(w)
      const d = Math.hypot(x - (px ?? col(i) * 18 + 9), y - 6 - (py ?? row(i) * 10 + 5))
      if (d < best) {
        best = d
        nearest = w.id
      }
    }
    s.selected = nearest
    if (nearest) s.playing = false
    s.notice = nearest ? "" : "No one is walking yet."
  }
  function point(e: PointerEvent<HTMLCanvasElement>) {
    const r = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width,
      y = (e.clientY - r.top) / r.height
    return { i: tile(clamp(Math.floor(x * SIZE)), clamp(Math.floor(y * SIZE))), x: x * W, y: y * H }
  }
  function press(e: PointerEvent<HTMLCanvasElement>) {
    if (!e.isPrimary || e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const { i, x, y } = point(e)
    s.hover = i
    if (s.brush === "inspect") {
      inspect(i, x, y)
      refresh()
      return
    }
    const moving = gates(s.brush)
    drag.current = { last: i, group: ++s.group, pointer: e.pointerId, gate: moving ? i : undefined }
    if (!moving) s.paint(i, s.group)
    refresh()
  }
  function move(e: PointerEvent<HTMLCanvasElement>) {
    if (!e.isPrimary) return
    const { i } = point(e),
      d = drag.current
    if (s.hover === i) return
    s.hover = i
    if (d && d.pointer === e.pointerId && d.gate === undefined) {
      for (const k of stroke(d.last, i)) s.paint(k, d.group)
      d.last = i
    }
    refresh()
  }
  function release(e: PointerEvent<HTMLCanvasElement>) {
    const d = drag.current
    if (!d || d.pointer !== e.pointerId) return
    if (d.gate !== undefined) {
      const { i } = point(e)
      const from = p.map[d.gate] === s.brush ? d.gate : undefined
      s.paint(i, d.group, from)
    } else move(e)
    drag.current = null
    s.hover = -1
    refresh()
  }
  function keyboard(e: KeyboardEvent<HTMLCanvasElement>) {
    const i = s.hover < 0 ? center : s.hover
    const x = col(i),
      y = row(i)
    switch (e.key) {
      case "ArrowRight":
        s.hover = tile(clamp(x + 1), y)
        break
      case "ArrowLeft":
        s.hover = tile(clamp(x - 1), y)
        break
      case "ArrowUp":
        s.hover = tile(x, clamp(y - 1))
        break
      case "ArrowDown":
        s.hover = tile(x, clamp(y + 1))
        break
      case "Enter":
        if (s.brush === "inspect") inspect(i)
        else s.paint(i, ++s.group)
        break
      case " ":
        toggle()
        break
      case "Escape":
        s.hover = -1
        break
      default:
        return
    }
    e.preventDefault()
    refresh()
  }

  const w = s.walker
  const action = (fn: () => void) => () => {
    fn()
    refresh()
  }
  const hint = p.done
    ? "Run complete. Send another crowd or pick a new experiment."
    : !p.ready
      ? !p.map.includes("start")
        ? "Add a blue entry to start a route."
        : "Add a gold goal to start the crowd."
      : p.waiting
        ? p.waiting + " waiting. Open a route from the red markers."
        : s.notice || tool[3]
  const closed = p.map[center] === "fence" || p.map[gap] === "fence"
  const canOpen = p.map[gap] === "fence"
  const changing = s.name === "fence" && closed
  const stats = [
    ["Arrived", p.finished, s.reference.finished],
    ["Crossed grass", p.crossings, s.reference.crossings],
    ["Avg. distance", p.average.toFixed(1), s.reference.average.toFixed(1)],
    ["Worn tiles", p.worn, s.reference.worn],
  ]
  return (
    <main className="sandbox">
      <header className="bar">
        <h1>
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden shapeRendering="crispEdges">
            <path fill="#6b9f3a" d="M0 2h7v4h3v4h4v4h5v4h5v4h-8v-4h-5v-4H7v-4H4V6H0zM14 2h10v10h-5V7h-5z" />
          </svg>
          Desire Path
        </h1>
        <nav>
          <a href="/research" target="_blank" rel="noopener">
            <FlaskConical /> Research
          </a>
          <a
            href="https://github.com/cashmoneymilan/Agent-Path-Decision-Model"
            aria-label="GitHub source"
            target="_blank"
            rel="noopener"
          >
            <Github />
            <span>GitHub</span>
          </a>
        </nav>
      </header>
      <div className="desk">
        <section className="stage" aria-label="Park and editor">
          <div className="world">
            <canvas
              width={W}
              height={H}
              tabIndex={0}
              ref={canvas}
              role="application"
              aria-label="Editable park"
              aria-describedby="keys"
              onPointerDown={press}
              onPointerMove={move}
              onPointerUp={release}
              onPointerCancel={() => {
                drag.current = null
                s.hover = -1
                refresh()
              }}
              onPointerLeave={() => {
                if (!drag.current) {
                  s.hover = -1
                  refresh()
                }
              }}
              onKeyDown={keyboard}
              onFocus={() => {
                s.hover = center
                refresh()
              }}
              onBlur={() => {
                s.hover = -1
                refresh()
              }}
            />
            <div className="tag">{places[s.name][1]}</div>
            {s.heat && <div className="tag heat">Trail wear · lightest = most worn</div>}
          </div>
          <div className="pad">
            <div className="line">
              <span className="label">
                <Footprints /> Foot traffic
              </span>
              <output aria-live="off" data-testid="arrivals">
                {p.finished} / {p.trips} arrived
              </output>
            </div>
            <div className="transport">
              <PixelButton variant="secondary" size="lg" onClick={toggle}>
                {!s.playing ? <Play /> : <Pause />}
                {p.done ? "Replay" : s.playing ? "Pause" : "Play"}
              </PixelButton>
              <PixelProgressBar value={p.finished} max={p.trips} segments={50} />
              <div className="choices">
                {[1, 2, 4].map((n) => (
                  <PixelButton
                    key={n}
                    variant={s.speed === n ? "primary" : "secondary"}
                    aria-pressed={s.speed === n}
                    onClick={action(() => (s.speed = n))}
                  >
                    {n}×
                  </PixelButton>
                ))}
              </div>
            </div>
            {p.done && (
              <PixelButton
                className="w-full mb-4"
                onClick={action(() => {
                  s.edit({ kind: "extend", count: 100 })
                  s.playing = true
                })}
              >
                Send 100 more
              </PixelButton>
            )}
            <div className="line">
              <h2 className="label">Edit park</h2>
              <button className="link" disabled={!s.cursor} onClick={action(() => s.undo())}>
                <Undo2 />
                Undo
              </button>
            </div>
            <div className="tools" role="group" aria-label="Drawing tools">
              {brushes.map(([id, title, Icon, desc]) => (
                <PixelButton
                  key={id}
                  title={desc}
                  aria-pressed={s.brush === id}
                  variant={s.brush === id ? "primary" : "secondary"}
                  onClick={() => choose(id)}
                >
                  <Icon />
                  {title}
                </PixelButton>
              ))}
            </div>
            <div role="status" className={"hint " + (p.waiting ? "attention" : "")}>
              {hint}
            </div>
            <span className="sr-only" id="keys">
              Arrow keys move. Enter uses the selected tool. Space toggles play.
            </span>
            <span className="sr-only" aria-live="polite">
              {s.hover >= 0 ? coord(s.hover) + " " + p.map[s.hover] : ""}
            </span>
          </div>
        </section>
        <aside className="pad">
          <section className="presets">
            <h2 className="label">Experiments</h2>
            <div className="scenario">
              {scenarios.map((name) => (
                <PixelButton
                  key={name}
                  variant={s.name === name ? "primary" : "secondary"}
                  aria-pressed={s.name === name}
                  onClick={action(() => {
                    if (name !== s.name) s.scenario(name)
                  })}
                >
                  {s.name === name && <Check />}
                  {places[name][0]}
                </PixelButton>
              ))}
            </div>
          </section>
          {w ? (
            <section className="experiment">
              <h2>Walker {w.id}</h2>
              <p>
                {w.goal < 0
                  ? "Waiting for a destination."
                  : !w.route.length
                    ? "Waiting for an opening."
                    : "Heading to " +
                      coord(w.goal) +
                      ". " +
                      (w.route.some((i) => lawn(p.map[i]))
                        ? "The route cuts across grass."
                        : "The route stays on pavement.")}
              </p>
              {sliders.slice(0, 4).map(([key, label]) => (
                <div className="line" key={key}>
                  {label}
                  <b>{Math.round(100 * w.traits[key as keyof typeof w.traits])}%</b>
                </div>
              ))}
              <button
                className="link"
                onClick={action(() => {
                  s.selected = 0
                  s.playing = true
                })}
              >
                Resume walk →
              </button>
            </section>
          ) : (
            <section className="experiment">
              {s.name === "fence" && (
                <>
                  <h2>
                    {changing
                      ? canOpen
                        ? "Will they take a new gap?"
                        : "Where will the next trail form?"
                      : "What happens if you block the shortcut?"}
                  </h2>
                  <p>
                    {changing
                      ? canOpen
                        ? "Watch the detour, then open a gap just above the trail."
                        : "Watch for a new trail. Erase more of the fence to change their options."
                      : "Drag a fence across the dirt trail, or build one here."}
                  </p>
                  <PixelButton
                    disabled={p.done}
                    variant="primary"
                    onClick={action(() => {
                      if (changing && canOpen) s.edit({ kind: "paint", at: gap, terrain: "grass" })
                      else if (changing) {
                        if (p.map[gap] === "grass") s.edit({ kind: "paint", at: gap, terrain: "fence" })
                        else s.notice = "Clear the gap tile with Erase first."
                      } else s.barrier()
                      s.playing = true
                    })}
                  >
                    {changing ? (canOpen ? "Open a gap" : "Close the gap") : "Build a fence"}
                  </PixelButton>
                </>
              )}
              {s.name === "lawn" && (
                <>
                  <h2>When should the sign go up?</h2>
                  <p>
                    Run the same crowd with the sign up from the start, after 50 people enter, or never.
                    Compare completed runs.
                  </p>
                  <div className="choices">
                    {(Object.keys(timings) as Timing[]).map((t) => (
                      <PixelButton
                        key={t}
                        variant={p.timing === t ? "primary" : "secondary"}
                        aria-pressed={p.timing === t}
                        onClick={action(() => s.scenario("lawn", t))}
                      >
                        {timings[t]}
                      </PixelButton>
                    ))}
                  </div>
                  {Object.entries(s.runs).map(([k, n]) => (
                    <div key={k} className="line">
                      {timings[k as Timing]}
                      <b>{n} crossed grass</b>
                    </div>
                  ))}
                </>
              )}
              {s.name === "campus" && (
                <>
                  <h2>Where would you pave?</h2>
                  <p>
                    Let paths form between the four gates. Draw a sidewalk along a busy trail, then compare
                    distance and wear with the untouched campus.
                  </p>
                  <PixelButton onClick={action(() => (s.heat = !s.heat))}>
                    {s.heat ? "Hide" : "Show"} trail wear
                  </PixelButton>
                </>
              )}
              {s.name === "blank" && (
                <>
                  <h2>Make your own park</h2>
                  <p>
                    Place an entry and a goal. Draw a path, add obstacles and see how the crowd adapts. Use
                    the matching gate tool to drag a flag.
                  </p>
                  <div className="line">
                    {indices(p.map, "start").length} entries · {indices(p.map, "goal").length} goals
                  </div>
                </>
              )}
            </section>
          )}

          <section className="readings">
            <div className="line">
              <h2 className="label">{p.done ? "Results" : "Live results"}</h2>
              <span>{p.crowd.length - p.waiting} walking</span>
            </div>
            <table>
              <thead>
                <tr>
                  <th>Metric</th>
                  <th>This run</th>
                  <th>Original</th>
                </tr>
              </thead>
              <tbody>
                {stats.map(([key, value, base]) => (
                  <tr key={key}>
                    <th>{key}</th>
                    <td>{value}</td>
                    <td>{base}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="small">
              {!s.initial.map.includes("start") || !s.initial.map.includes("goal")
                ? "Restart on this map to set a baseline."
                : "Original follows the starting map and settings."}{" "}
              Distance is in tiles.
            </p>
          </section>
          <details>
            <summary>
              <SlidersHorizontal /> Crowd & terrain <ChevronDown />
            </summary>
            <div className="settings">
              {sliders.map(([key, label]) => (
                <label key={key}>
                  {label}
                  <span>
                    {key === "interval" ? (p.settings.interval / HZ).toFixed(1) + "s" : p.settings[key] + "%"}
                  </span>
                  <input
                    type="range"
                    min={key === "interval" ? 9 : 0}
                    max={key === "interval" ? 60 : 100}
                    step={key === "interval" ? 3 : 5}
                    value={p.settings[key]}
                    aria-label={label}
                    onChange={(e) => {
                      s.edit({ kind: "tune", settings: { [key]: Number(e.target.value) } })
                      refresh()
                    }}
                  />
                </label>
              ))}
              <p className="small">
                Changes affect current walkers and new arrivals. Faster playback keeps the same simulation
                clock.
              </p>
            </div>
          </details>
          <details>
            <summary>
              <RotateCcw /> Replay & reset <ChevronDown />
            </summary>
            <div className="settings">
              <PixelButton variant="secondary" onClick={action(() => s.repeat())}>
                Replay timed edits
              </PixelButton>
              <PixelButton variant="secondary" onClick={action(() => s.restart())}>
                Restart on this map
              </PixelButton>
              <PixelButton variant="secondary" onClick={action(() => s.scenario(s.name))}>
                Restore original map
              </PixelButton>
              <p className="small">
                Replay follows the same arrivals and edits. Change anything to take a new direction. Restart
                keeps the current layout and clears tracks.
              </p>
            </div>
          </details>
        </aside>
      </div>
    </main>
  )
}
