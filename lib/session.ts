import { bridge, concourse } from "./atlas"
import {
  Park,
  advance,
  setup,
  strip,
  HZ,
  tile,
  gates,
  type Paint,
  type Change,
  type Event,
  type MapName,
  type Timing,
  type Setup,
} from "./park"

export type Brush = Paint["terrain"] | "inspect"
export const center = tile(10, 12)
export const gap = tile(10, 11)

export { stroke } from "./grid"

export class Session {
  name: MapName = "fence"
  initial = setup(this.name)
  park = new Park(this.initial)
  reference = new Park(this.initial)
  log: Event[] = []
  cursor = 0
  group = 0
  speed = 1
  playing = true
  reduced = false
  compare = false
  heat = false
  selected = 0
  brush: Brush = "fence"
  hover = -1
  notice = ""
  custom = false
  runs: Partial<Record<Timing, number>> = {}

  opening = true
  side: "inner" | "outer" | null = null
  widths: Partial<Record<"inner" | "outer", number>> = {}
  instant = false

  get rate() {
    if (!this.opening) return this.speed
    const elapsed = this.park.tick - this.park.firstTick
    return this.park.firstCrossing && elapsed < 2 * HZ ? 1 : 4
  }
  setRate(rate: number) {
    this.opening = false
    this.speed = rate
  }
  // Play the same edit timeline under a different information rule.
  knowledge(instant: boolean) {
    const before = this.park.tick,
      playing = this.playing
    this.instant = instant
    this.initial = { ...this.initial, settings: { ...this.initial.settings, sight: instant ? 0 : 3 } }
    this.runs = {}
    this.widths = {}
    this.repeat()
    this.playing = playing
    this.forward(before)
    this.notice = instant
      ? "Everyone knows each edit immediately."
      : "Walkers learn about changes as they approach."
  }
  width(side: "inner" | "outer") {
    this.scenario("sidewalk")
    this.side = side
    const group = ++this.group
    for (const at of strip(side)) this.edit({ kind: "paint", at, terrain: "path" }, group)
    this.setRate(4)
  }
  get crossing() {
    return this.name === "central" ? bridge : this.name === "plaza" ? concourse : []
  }
  get crossingState() {
    const map = this.park.map,
      cells = this.crossing
    if (!cells.length) return "edited"
    if (cells.every((at) => map[at] === "fence")) return "closed"
    if (cells.every((at) => map[at] === "path")) return "open"
    return "edited"
  }
  toggleCrossing() {
    const state = this.crossingState
    if (state === "edited") return
    const group = ++this.group
    if (this.complete) this.edit({ kind: "extend", count: 100 }, group)
    for (const at of this.crossing)
      this.edit({ kind: "paint", at, terrain: state === "open" ? "fence" : "path" }, group)
    this.playing = !this.reduced
  }
  removePaths() {
    const group = ++this.group
    this.park.map.forEach((t, at) => {
      if (t === "path") this.edit({ kind: "paint", at, terrain: "grass" }, group)
    })
  }
  get walker() {
    return this.park.crowd.find((w) => w.id === this.selected)
  }
  get pending() {
    return this.cursor < this.log.length
  }

  get complete() {
    return this.park.done && !this.pending
  }

  private completeReference() {
    const ref = this.reference
    // A route can be longer in the original, so finish its cohort separately.
    if (!ref.done && ref.ready) advance(ref, (ref.trips - ref.started) * ref.settings.interval + 5000)
  }
  forward(ticks: number) {
    let before = this.park.tick
    const cursor = this.cursor
    this.cursor = advance(this.park, ticks, this.log, this.cursor)
    // Respect the pause between cohorts even if a fast replay spans the boundary.
    for (let i = cursor; i < this.cursor; i++) {
      const { change, tick } = this.log[i]
      if (change.kind !== "extend") continue
      advance(this.reference, tick - before)
      this.completeReference()
      this.reference.change(change)
      before = tick
    }
    advance(this.reference, this.park.tick - before)
    if (this.complete) {
      this.playing = false
      if (this.side && this.log.length === 10 && this.park.trips === 100)
        this.widths[this.side] = this.park.usedExtension
      this.completeReference()
      if (this.name === "lawn" && !this.custom && this.log.length === 0 && this.park.trips === 100)
        this.runs[this.park.timing] = this.park.crossings
    }
  }

  private load(c: Setup) {
    this.initial = c
    this.park = new Park(c)
    this.reference = new Park(c)
    this.cursor = 0
    this.selected = 0
    this.hover = -1
    this.notice = ""
    this.playing = !this.reduced
  }

  scenario(name: MapName, timing: Timing = "never") {
    if (this.name !== name) {
      this.runs = {}
      this.widths = {}
    }
    this.side = null
    this.opening = name === "fence"
    this.speed = name === "blank" ? 1 : 4
    this.name = name
    this.custom = false
    this.log = []
    this.compare = false
    this.heat = false
    const c = setup(name, timing)
    c.settings.sight = this.instant ? 0 : 3
    this.load(c)
    this.brush = name === "blank" ? "start" : name === "fence" ? "fence" : "path"
  }

  restart() {
    const p = this.park
    this.custom = true
    this.opening = false
    this.side = null
    this.log = []
    this.runs = {}
    this.load({
      name: this.name,
      map: p.map.slice(),
      timing: "never",
      settings: { ...p.settings },
      trips: p.trips,
    })
  }
  repeat() {
    this.load(this.initial)
    this.cursor = advance(this.park, 0, this.log)
  }
  edit(change: Change, group = ++this.group) {
    if (!this.park.change(change)) return false
    if (this.opening) this.setRate(1)
    if (change.kind === "extend") this.reference.change(change)
    if (this.pending) this.log = this.log.slice(0, this.cursor)
    this.log.push({ change, group, tick: this.park.tick })
    this.cursor++
    this.notice = ""
    return true
  }
  undo() {
    if (!this.cursor) return
    const group = this.log[this.cursor - 1].group
    this.log = this.log.slice(0, this.cursor).filter((e) => e.group !== group)
    const { tick } = this.park
    const playing = this.playing
    this.repeat()
    this.playing = playing
    this.forward(tick)
    if (this.side && !this.log.length) this.side = null
    this.notice = "Last action undone."
  }
  paint(at: number, group: number, from?: number) {
    const terrain = this.brush
    if (terrain === "inspect") return
    const finished = this.park.done
    if (!this.edit({ kind: "paint", terrain, at, from }, group)) {
      if (gates(this.park.map[at]) && terrain !== this.park.map[at])
        this.notice = "Use Erase to remove a gate."
      return
    }
    if (finished) {
      // Keep this visit in the same undo group as the brush stroke that triggered it.
      this.edit({ kind: "extend", count: 100 }, group)
      this.playing = !this.reduced
    }
    if (terrain === "start" && !this.park.map.includes("goal")) this.brush = "goal"
    else if (terrain === "goal" && this.park.ready) this.brush = "path"
  }
  barrier() {
    const group = ++this.group
    for (let y = 9; y <= 14; y++) {
      const at = tile(10, y)
      if (this.park.map[at] === "grass") this.edit({ kind: "paint", terrain: "fence", at }, group)
    }
    if (this.park.map[center] !== "fence" && this.park.map[gap] !== "fence") {
      this.notice = "Clear the middle of the trail first, or draw your own fence."
    }
    this.brush = "grass"
  }
}
