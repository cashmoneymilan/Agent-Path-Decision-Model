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
  passable,
  type MapName,
  type Walker,
  type Park,
  type Settings,
  type Timing,
} from "@/lib/park"
import { nameOf, ageOf, description } from "@/lib/people"
import { renderer, position, W, H, walkerArt } from "@/lib/paint"
import { referenceFor, compareRoutes, MIN_TRIPS } from "@/lib/comparison"
import "./park.css"

const brushes = [
  ["inspect", "Inspect", Search, "Pick a walker to see their route and preferences."],
  ["fence", "Fence", Fence, "Drag across the trail to block it. Erase a section to open a gap."],
  ["path", "Path", Route, "Draw pavement over a trail to make the route permanent."],
  ["sign", "Sign", Signpost, "Nearby signs reinforce one another. Each extra sign adds a little less."],
  ["tree", "Tree", TreePine, "Plant trees to block a route."],
  ["water", "Water", Waves, "Paint a pond. Walkers must go around the water."],
  ["start", "Entry", LogIn, "Place an entrance or drag an existing blue flag to move it."],
  ["goal", "Goal", Flag, "Place a destination or drag an existing gold flag to move it."],
  ["grass", "Erase", Eraser, "Restore grass or remove a gate. Drag to clear several tiles."],
] as const
const places: Record<MapName, [string, string]> = {
  fence: ["The fence", "Pinewood Nature Reserve"],
  sidewalk: ["Sidewalk", "Pinewood Nature Reserve"],
  lawn: ["The lawn", "Pinewood Nature Reserve"],
  blank: ["Blank map", "Your park"],
  trinity: ["Trinity Bellwoods", "Trinity Bellwoods · Toronto"],
  central: ["Central Park", "Central Park · NYC"],
  campus: ["Campus", "Maple Grove University"],
  plaza: ["Urban plaza", "Market Square Station"],
}
const timings: Record<Timing, string> = { early: "At the start", late: "After 50", never: "No sign" }
const sliders: [keyof Settings, string][] = [
  ["pressure", "Time pressure"],
  ["rules", "Rule sensitivity"],
  ["risk", "Risk aversion"],
  ["habit", "Follow trails"],
  ["social", "Follow people"],
  ["growth", "Grass regrowth"],
  ["interval", "Arrival interval"],
]
const scenarios = Object.keys(places) as MapName[]

function perspective(p: Park, w: Walker) {
  if (w.goal < 0) return "Waiting for a destination."
  if (!w.route.length) return "Waiting for a way out."
  if (w.pause) return "I’ll have to go around."
  if (w.route.some((at) => !passable(p.map[at]))) return "My route looks clear from here."
  if (w.following) return "Following " + nameOf(w.following) + " toward the flag."
  if (w.newsUntil > p.tick) return w.lastNews
  return w.route.some((i) => lawn(w.known[i]))
    ? "Taking a shortcut across grass."
    : "Sticking to the sidewalk."
}

function fenceExperiment(s: Session) {
  const p = s.park
  if (p.map[gap] === "fence")
    return ["Who’ll find a way through?", "Open a gap above the old trail. Watch who notices first."]
  if (p.map[center] === "fence") {
    const passage = p.openings.get(gap)
    const first = passage?.values().next().value
    if (first)
      return [
        nameOf(first) + " found the gap!",
        passage?.size + " through so far. Close it again or inspect a walker.",
      ]
    return ["Who’ll spot the gap?", "Watch the opening just above the old trail."]
  }
  return [
    p.firstCrossing ? "Can you save the lawn?" : "Will anyone cut across?",
    s.complete
      ? "Try the same people again. They remember their last route."
      : "Draw a fence across the grass or try the one below.",
  ]
}

function report(s: Session) {
  const p = s.park,
    w = s.walker
  if (w) {
    const who = nameOf(w.id) + " · "
    if (w.pause) return who + "Spotted a barrier!"
    if (!w.route.length) return who + "Waiting for a route"
    if (w.route.some((at) => !passable(p.map[at])))
      return who + (w.startled ? "Another barrier out of sight" : "Hasn’t spotted the barrier yet")
    if (w.following) return who + "Following " + nameOf(w.following)
    return who + "Heading to " + coord(w.goal, p.size)
  }
  if (!p.ready) return "Build a route between two flags."
  if (s.compare && !p.waiting)
    return compareRoutes(p)
      .map((r) => r.label + " " + r.matched + "/" + r.samples)
      .join(" · ")
  if (p.size !== SIZE && !p.firstCrossing) return "Blue flags are entrances. Walkers head for gold flags."
  if (p.waiting) return p.waiting + " waiting for a way through."
  if (s.name === "sidewalk" && s.side)
    return p.usedExtension + " used the " + (s.side === "inner" ? "inside" : "outside") + " edge."
  if (s.complete) return p.enteredGrass + " of " + p.finished + " trips went over grass."
  if (p.done) return "Waiting for the next recorded edit."
  if (s.name === "fence" && s.opening && !p.firstCrossing) return "You spent $200,000 on a sidewalk."
  const through = s.name === "fence" ? p.openings.get(gap) : undefined
  if (through) {
    const first = through.values().next().value
    if (!first) return "The gap is open. Who will find it?"
    return nameOf(first) + " found the gap. " + through.size + " through so far."
  }
  const surprised = p.crowd.find((v) => v.pause)
  if (surprised) return nameOf(surprised.id) + " just spotted a barrier!"
  if (p.firstCrossing && p.tick - p.firstTick < 2 * HZ)
    return nameOf(p.firstCrossing) + " is first onto the grass."
  const peer = p.crowd.find((v) => v.following)
  if (peer) return nameOf(peer.id) + " is following " + nameOf(peer.following) + "."
  if (p.trips > 100) return "The same walkers are back with a route in mind."
  if (p.firstCrossing)
    return nameOf(p.firstCrossing) + " went first. " + (p.enteredGrass - 1) + " more took the grass."
  return p.started + " on their way through the park."
}
const coord = (i: number, size: number) => [col(i, size) + 1, row(i, size) + 1].join(", ")

const toolArt: Partial<Record<Brush, React.ReactNode>> = {
  fence: (
    <>
      <path fill="#47382e" d="M0 5h20v4H0zm0 6h20v4H0zM2 2h4v16H2zm12 0h4v16h-4z" />
      <path fill="#d59750" d="M0 5h20v2H0zm0 6h20v2H0zM2 2h3v15H2zm12 0h3v15h-3z" />
      <path fill="#ffe2a0" d="M2 2h3v2H2zm12 0h3v2h-3zM6 5h8v1H6z" />
    </>
  ),
  path: (
    <>
      <path fill="#716852" d="M1 14h4v-4h4V6h3V2h7v6h-4v5h-4v5H1z" />
      <path fill="#d4cbab" d="M1 14h5v-4h4V6h3V2h6v4h-5v4h-4v4H9v3H1z" />
      <path fill="#999580" d="M1 15h7v1H1zm10-8h3v1h-3zm3-4h5v1h-5z" />
    </>
  ),
  sign: (
    <>
      <path fill="#936844" d="M9 10h3v9H9z" />
      <path fill="#fff0ce" d="M2 2h16v12H2z" />
      <path
        fill="#b54335"
        fillRule="evenodd"
        d="M6 3h8v2h2v6h-2v2H6v-2H4V5h2zm1 2v1H6v4h1v1h6v-1h1V6h-1V5z"
      />
      <path d="M6 5h3v2h3v2h2v2h-3V9H8V7H6z" fill="#b54335" />
    </>
  ),
  tree: (
    <>
      <path fill="#996740" d="M8 14h4v5H8z" />
      <path d="M8 1h4v3h2v3h-1v2h3v3h-1v2h3v2H2v-2h3v-2H4V9h3V7H6V4h2z" fill="#377551" />
      <path d="M8 1h3v4H9v2H6V5h2zM6 8h5v2H8v2H4v-2h2zm-1 5h6v2H3v-1h2z" fill="#a2ba4c" />
    </>
  ),
  water: (
    <>
      <path fill="#398694" d="M2 5h16v2h2v8h-2v2H2v-2H0V7h2z" />
      <path fill="#76b9b0" d="M3 4h6v2h5V4h4v2h2v2H0V6h3zm-1 8h6v2H2zm9-2h8v2h-8z" />
      <path fill="#fff0ce" d="M5 9h4v1H5z" />
    </>
  ),
  start: (
    <>
      <path fill="#d4cbab" d="M4 2h2v17H4z" />
      <path fill="#91bdeb" d="M6 2h12v10H6z" />
      <path fill="#263346" d="M8 6h5V4h1v1h1v1h1v2h-1v1h-1v1h-1V8H8z" />
    </>
  ),
  goal: (
    <>
      <path fill="#d4cbab" d="M4 2h2v17H4z" />
      <path fill="#f1b34f" d="M6 2h12v10H6z" />
      <path fill="#263346" d="M8 4h3v3H8zm3 3h3v3h-3zm3-3h3v3h-3z" />
    </>
  ),
  grass: (
    <>
      <path fill="#ed869c" d="M2 12h2v-2h2V8h2V6h2V4h2V2h3v2h2v2h2v3h-2v2h-2v2h-2v2h-2v2H5v-2H2z" />
      <path fill="#f2ebc4" d="M2 12h2v-2h2V8h2v2h2v2h2v2h-2v3H5v-2H2zm10 5h7v1h-7z" />
    </>
  ),
  inspect: (
    <>
      <path fill="#d4cbab" d="M4 1h8v2h2v2h2v6h-2v2h-2v2H5v-2H3v-2H1V5h2V3h1z" />
      <path fill="#398694" d="M5 3h6v2h2v6h-2v2H5v-2H3V5h2z" />
      <path fill="#f2ebc4" d="M5 5h4v1H6v3H5z" />
      <path fill="#d59750" d="M12 12h3v2h2v2h2v3h-3v-2h-2v-2h-2z" />
    </>
  ),
}

function portrait(el: HTMLCanvasElement | null, id: number) {
  const ctx = el?.getContext("2d")
  if (!ctx) return
  ctx.clearRect(0, 0, 24, 24)
  walkerArt(ctx, 12, 20, id, 1, 1)
}

export default function Sandbox() {
  const [s] = useState(() => new Session())
  const [, update] = useReducer((n) => n + 1, 0)
  const canvas = useRef<HTMLCanvasElement>(null)
  const drag = useRef<{ last: number; group: number; gate?: number; pointer: number } | null>(null)
  const draw = useRef<ReturnType<typeof renderer> | null>(null)
  const refresh = () => {
    draw.current?.(s.park, s.hover, s.selected, s.reduced, s.heat, s.compare)
    update()
  }

  useEffect(() => {
    const paint = renderer(canvas.current!)
    draw.current = paint
    const start = new URLSearchParams(location.search).get("map")
    if (start && scenarios.includes(start as MapName) && s.name !== start) s.scenario(start as MapName)
    const motion = matchMedia("(prefers-reduced-motion: reduce)")
    const adapt = () => {
      s.reduced = motion.matches
      if (s.reduced) s.playing = false
      paint(s.park, s.hover, s.selected, s.reduced, s.heat, s.compare)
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
        fraction += (Math.max(0, elapsed) * s.rate * HZ) / 1000
        const ticks = Math.floor(fraction)
        if (ticks) {
          fraction -= ticks
          s.forward(ticks)
          paint(s.park, s.hover, s.selected, s.reduced, s.heat, s.compare)
          if (now - lastUI > 100 || s.complete || !s.park.ready) {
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
  const district = p.size !== SIZE
  const study = referenceFor(s.name)
  const clamp = (value: number) => Math.max(0, Math.min(p.size - 1, value))
  const focusCell = district ? tile(16, 16, p.size) : center
  const tool = brushes.find((b) => b[0] === s.brush)!
  const toggle = () => {
    if (s.complete) {
      s.repeat()
      s.playing = true
    } else s.playing = !s.playing
    refresh()
  }
  function choose(b: Brush) {
    s.brush = b
    if (!s.playing || b === "inspect") s.selected = 0
    s.notice = ""
    refresh()
  }
  function inspect(i: number, px?: number, py?: number) {
    s.compare = false
    let nearest = 0,
      best = Infinity
    for (const w of s.park.crowd) {
      const { x, y } = position(w)
      const d = Math.hypot(x - (px ?? col(i, p.size) * 18 + 9), y - 6 - (py ?? row(i, p.size) * 10 + 5))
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
    return {
      i: tile(clamp(Math.floor(x * p.size)), clamp(Math.floor(y * p.size)), p.size),
      x: x * p.size * 18,
      y: y * p.size * 10,
    }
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
      for (const k of stroke(d.last, i, p.size)) s.paint(k, d.group)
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
    const i = s.hover < 0 ? focusCell : s.hover
    const x = col(i, p.size),
      y = row(i, p.size)
    switch (e.key) {
      case "ArrowRight":
        s.hover = tile(clamp(x + 1), y, p.size)
        break
      case "ArrowLeft":
        s.hover = tile(clamp(x - 1), y, p.size)
        break
      case "ArrowUp":
        s.hover = tile(x, clamp(y - 1), p.size)
        break
      case "ArrowDown":
        s.hover = tile(x, clamp(y + 1), p.size)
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
  const hint = s.complete
    ? "Edit the park to bring the same 100 walkers back."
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
  const [question, suggestion] = fenceExperiment(s)
  const stats = [
    ["Arrived", p.finished, s.reference.finished],
    ["Used grass", p.enteredGrass, s.reference.enteredGrass],
    ["Avg. distance", p.average.toFixed(1), s.reference.average.toFixed(1)],
    ["Worn tiles", p.worn, s.reference.worn],
    ["Surprised", p.surprises, s.reference.surprises],
    ["Followed others", p.followers, s.reference.followers],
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
          <a className="jump" href="#maps">
            Maps ↓
          </a>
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
          <div className={district ? "world district" : "world"}>
            {district && (
              <div className="line label">
                <span>{places[s.name][1]}</span>
                <span className="quote">{p.enteredGrass} used grass</span>
              </div>
            )}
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
                s.hover = focusCell
                refresh()
              }}
              onBlur={() => {
                s.hover = -1
                refresh()
              }}
            />
            {!district && (s.hover < 0 || row(s.hover) > 2) && <div className="tag">{places[s.name][1]}</div>}
            {!district && (s.hover < 0 || row(s.hover) > 2) && (
              <div className="tag tally">
                <Footprints /> {p.enteredGrass} used grass
              </div>
            )}
            {s.compare && study && (
              <div className="line small legend">
                <span className="quote">■ {s.name === "trinity" ? "Grass tracks" : "Foot traffic"}</span>
                <span>┄ {s.name === "trinity" ? "City survey" : "Mapped paths"}</span>
              </div>
            )}
            {s.heat && <div className="tag heat">Trail wear · lightest = most worn</div>}
          </div>
          <div className="bulletin" aria-live="off">
            <span className="label">
              {w ? "Following" : s.compare ? "Overlap" : s.complete ? "Results" : "Park news"}
            </span>
            <strong>{report(s)}</strong>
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
                {s.complete ? "Replay" : s.playing ? "Pause" : "Play"}
              </PixelButton>
              <PixelProgressBar value={p.finished} max={p.trips} segments={50} />
              <div className="choices">
                {[1, 2, 4].map((n) => (
                  <PixelButton
                    key={n}
                    variant={s.rate === n ? "primary" : "secondary"}
                    aria-pressed={s.rate === n}
                    onClick={action(() => s.setRate(n))}
                  >
                    {n}×
                  </PixelButton>
                ))}
              </div>
            </div>
            {s.complete && (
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
                  {toolArt[id] ? (
                    <svg viewBox="0 0 20 20" shapeRendering="crispEdges" aria-hidden>
                      {toolArt[id]}
                    </svg>
                  ) : (
                    <Icon />
                  )}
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
              {s.hover >= 0 ? coord(s.hover, p.size) + " " + p.map[s.hover] : ""}
            </span>
          </div>
        </section>
        <aside className="pad">
          <section id="maps" className="presets">
            <h2 className="label">Maps & experiments</h2>
            <div className="scenario">
              {scenarios.map((name) => (
                <PixelButton
                  key={name}
                  variant={s.name === name ? "primary" : "secondary"}
                  aria-pressed={s.name === name}
                  onClick={action(() => {
                    if (name !== s.name) {
                      s.scenario(name)
                      const url = new URL(location.href)
                      if (name === "fence") url.searchParams.delete("map")
                      else url.searchParams.set("map", name)
                      url.hash = ""
                      history.replaceState(history.state, "", url)
                    }
                    if (matchMedia("(max-width: 1023px)").matches) window.scrollTo(0, 0)
                  })}
                >
                  {s.name === name && name !== "trinity" && <Check />}
                  {places[name][0]}
                </PixelButton>
              ))}
            </div>
          </section>
          {w ? (
            <section className="experiment">
              <div className="profile">
                <canvas width={24} height={24} ref={(el) => portrait(el, w.id)} aria-hidden />
                <div>
                  <span className="label">
                    Walker {w.id} · {ageOf(w.id)} years old
                  </span>
                  <h2 aria-label={"Walker " + w.id + " · " + nameOf(w.id)}>{nameOf(w.id)}</h2>
                </div>
              </div>
              <p>
                {description(w)}. {w.previous.length ? "Remembers a previous visit." : "First visit."}
              </p>
              <div className="quote">{perspective(p, w)}</div>
              <p className="small">
                {s.instant
                  ? "Knows the whole park."
                  : "Bright ground is in sight. Faded ground is out of view."}{" "}
                Dots show the intended route.
              </p>
              <div className="line">
                <span>Changes spotted</span>
                <b>{w.discoveries}</b>
              </div>
              {sliders.slice(0, 4).map(([key, label]) => (
                <div className="line" key={key}>
                  {label}
                  <b>{Math.round(100 * w.traits[key as keyof typeof w.traits])}%</b>
                </div>
              ))}
              <div className="choices">
                <PixelButton
                  onClick={action(() => {
                    s.playing = !s.playing
                    s.setRate(1)
                  })}
                >
                  {s.playing ? "Hold" : "Follow " + nameOf(w.id)}
                </PixelButton>
                <PixelButton
                  variant="secondary"
                  onClick={action(() => {
                    s.selected = 0
                    s.playing = true
                  })}
                >
                  Resume walk →
                </PixelButton>
              </div>
            </section>
          ) : (
            <section className="experiment">
              {s.name === "fence" && (
                <>
                  <h2>{question}</h2>
                  <p>{suggestion}</p>
                  <PixelButton
                    onClick={action(() => {
                      if (s.complete) s.edit({ kind: "extend", count: 100 })
                      if (changing && canOpen) s.edit({ kind: "paint", at: gap, terrain: "grass" })
                      else if (changing) {
                        if (p.map[gap] === "grass") s.edit({ kind: "paint", at: gap, terrain: "fence" })
                        else s.notice = "Clear the gap tile with Erase first."
                      } else s.barrier()
                      s.playing = true
                    })}
                  >
                    <Fence />
                    {changing ? (canOpen ? "Open a gap" : "Close the gap") : "Build a fence"}
                  </PixelButton>
                </>
              )}
              {s.name === "sidewalk" && (
                <>
                  <h2>Which side would you widen?</h2>
                  <p>Give the top sidewalk ten extra tiles. Each choice restarts the same crowd.</p>
                  <div className="choices">
                    {(["inner", "outer"] as const).map((side) => (
                      <PixelButton
                        key={side}
                        variant={s.side === side ? "primary" : "secondary"}
                        aria-pressed={s.side === side}
                        onClick={action(() => s.width(side))}
                      >
                        {side === "inner" ? "Inside edge" : "Outside edge"}
                      </PixelButton>
                    ))}
                  </div>
                  {s.side && (
                    <div className="line">
                      Used the extra space
                      <b>
                        {p.usedExtension} / {p.started}
                      </b>
                    </div>
                  )}
                  {Object.entries(s.widths).map(([key, n]) => (
                    <div key={key} className="line">
                      {key === "inner" ? "Inside" : "Outside"} · final<b>{n} / 100</b>
                    </div>
                  ))}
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
              {study && (
                <>
                  <h2>
                    {s.name === "trinity" ? "Did they find the real trails?" : "Who takes Gapstow Bridge?"}
                  </h2>
                  {!s.compare && (
                    <p>
                      {s.name === "trinity"
                        ? "Watch the grass by the ball fields. Then compare the new tracks with two shortcuts Toronto mapped here."
                        : "Follow the crowd around the Pond. Close the bridge and watch the route along the bank."}
                    </p>
                  )}
                  <PixelButton
                    aria-pressed={s.compare}
                    onClick={action(() => {
                      s.compare = !s.compare
                    })}
                  >
                    {s.compare
                      ? "Hide comparison"
                      : s.name === "trinity"
                        ? "Reveal real trails"
                        : "Compare mapped walks"}
                  </PixelButton>
                  {s.compare && (
                    <>
                      <p className="small">{study.note}</p>
                      {compareRoutes(p).map((item) => (
                        <div className="line" key={item.label}>
                          {item.label}
                          <b>
                            {item.matched} / {item.samples}
                          </b>
                        </div>
                      ))}
                      <p className="small">
                        Reference tiles within one step of {MIN_TRIPS}+{" "}
                        {s.name === "trinity" ? "grass crossings" : "visits"} in this run. Edits keep earlier
                        tracks.
                      </p>
                      <a href={study.url} className="link small" rel="noopener noreferrer" target="_blank">
                        {study.source} ↗
                      </a>
                    </>
                  )}
                </>
              )}
              {s.name === "plaza" && (
                <>
                  <h2>What if the west approach closes?</h2>
                  <p>
                    Commuters cross the station square in three directions. Block the approach and see which
                    corners of the fountain they cut.
                  </p>
                </>
              )}
              {(s.name === "central" || s.name === "plaza") && (
                <>
                  <PixelButton
                    variant={study ? "secondary" : "primary"}
                    disabled={s.crossingState === "edited"}
                    onClick={action(() => s.toggleCrossing())}
                  >
                    {s.crossingState === "edited"
                      ? "Crossing edited"
                      : (s.crossingState === "open" ? "Close " : "Reopen ") +
                        (s.name === "central" ? "Gapstow Bridge" : "west approach")}
                  </PixelButton>
                  {s.crossingState === "edited" && (
                    <p className="small">
                      Your edits changed this crossing. Undo or restore the map to use the preset.
                    </p>
                  )}
                </>
              )}
              {s.name === "campus" && (
                <>
                  <h2>Where would you pave?</h2>
                  <p>
                    Class starts soon. Time pressure is high. Pave a worn diagonal between halls and compare
                    it with the original quad.
                  </p>
                  <PixelButton
                    variant="secondary"
                    onClick={action(() => {
                      if (s.complete) s.edit({ kind: "extend", count: 100 })
                      s.removePaths()
                      s.playing = !s.reduced
                    })}
                    disabled={!p.map.includes("path")}
                  >
                    Remove sidewalks
                  </PixelButton>
                </>
              )}
              {district && !study && (
                <PixelButton
                  variant="secondary"
                  aria-pressed={s.heat}
                  onClick={action(() => (s.heat = !s.heat))}
                >
                  {s.heat ? "Hide" : "Show"} trail wear
                </PixelButton>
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

          <section className="knowledge">
            <h2 className="label">What walkers know</h2>
            <div className="choices">
              {[false, true].map((instant) => (
                <PixelButton
                  key={String(instant)}
                  variant={s.instant === instant ? "primary" : "secondary"}
                  aria-pressed={s.instant === instant}
                  onClick={action(() => {
                    if (s.instant !== instant) s.knowledge(instant)
                  })}
                >
                  {instant ? "Whole map" : "Local view"}
                </PixelButton>
              ))}
            </div>
            <p className="small">
              {s.instant
                ? "Everyone gets every update immediately."
                : "Walkers spot edits up close and share gaps. Inspect one to see their plan."}
            </p>
          </section>
          <section className="readings" hidden={!!w}>
            <div className="line">
              <h2 className="label">{s.complete ? "Results" : "Live results"}</h2>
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
