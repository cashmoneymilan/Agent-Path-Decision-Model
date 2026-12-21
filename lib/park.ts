// A tile is its row-major index. All times in the model are integer ticks.
export const SIZE = 20
export const HZ = 30
export const tile = (x: number, y: number) => x + y * SIZE
export const col = (i: number) => i % SIZE
export const row = (i: number) => Math.floor(i / SIZE)
export const distance = (a: number, b: number) => Math.hypot(col(a) - col(b), row(a) - row(b))
export type Terrain = "grass" | "path" | "tree" | "water" | "fence" | "sign" | "start" | "goal"
export type MapName = "fence" | "lawn" | "campus" | "blank"
export type Timing = "early" | "late" | "never"
export const passable = (t?: Terrain) => !!t && t !== "tree" && t !== "water" && t !== "fence"
export const lawn = (t: Terrain) => t === "grass" || t === "sign"
export const gates = (t: Terrain) => t === "start" || t === "goal"
export const indices = (map: Terrain[], type: Terrain) => map.flatMap((t, i) => (t === type ? [i] : []))
export const signSite = tile(5, 12)

export function landscape(name: MapName) {
  const map = Array<Terrain>(SIZE * SIZE).fill("grass")
  if (name === "blank") return map
  const rows =
    name === "campus"
      ? [
          "TTTTTTTTTTTTTTTTTTTT",
          "TTT...T...T.T....TTT",
          "TT...............TTT",
          "T..S============G..T",
          "T..................T",
          "T........TT........T",
          "T..................T",
          "T..........TT......T",
          "....................",
          "......TT............",
          "T..................T",
          "T.........TT.......T",
          "...................T",
          "...................T",
          "........TT.........T",
          "T..................T",
          "T..S============G..T",
          "TT.....TTT........TT",
          "TTT..TTTTT....TTTTTT",
          "TTTTTTTTTTTTTTTTTTTT",
        ]
      : [
          "TTTTTTTTTTTTTTTTTTTT",
          "TTTTTTTT.TTTTTTTTTTT",
          "TTTT.TT...TT..TTTTTT",
          "TTT..............TTT",
          "TT...............TTT",
          "TT...==========...TT",
          "T...=..........=...T",
          "T...=..........=...T",
          "T..=...T....T...=..T",
          "...=...TT...TT..=...",
          "..=..............=..",
          "..=..............=..",
          "S==..............==G",
          "....................",
          "T...........~~~....T",
          "TT...T....~~~~~~~.TT",
          "TTTTTTT...~~~~~~~~TT",
          "TTTTTTTT.~~~~~~~~~TT",
          "TTTTTTTTT~~~~~~~~~TT",
          "TTTTTTTTTT~~~~~~~TTT",
        ]
  const key: Record<string, Terrain> = {
    T: "tree",
    "=": "path",
    S: "start",
    G: "goal",
    "~": "water",
    ".": "grass",
  }
  rows.forEach((line, y) => [...line].forEach((c, x) => (map[tile(x, y)] = key[c])))
  return map
}

export const defaults = { pressure: 50, rules: 50, risk: 50, habit: 75, growth: 40, interval: 21 }
export type Settings = typeof defaults
export type Traits = Pick<Settings, "pressure" | "rules" | "risk" | "habit">
export interface Walker {
  id: number
  at: number
  goal: number
  route: number[]
  progress: number
  length: number
  onGrass: boolean
  traits: Traits
}

function traitsFor(id: number, settings: Settings): Traits {
  // Sampling by trip number keeps the same people in every comparison.
  let n = Math.imul(id, 2654435761) >>> 0
  const trait = (mean: number) => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    return Math.max(0, Math.min(1, mean / 100 + (n / 4294967296 - 0.5) * 0.96))
  }
  return {
    pressure: trait(settings.pressure),
    rules: trait(settings.rules),
    risk: trait(settings.risk),
    habit: trait(settings.habit),
  }
}

// Eight directions. A diagonal requires BOTH cardinal sides to be open.
const edges = Array.from({ length: SIZE * SIZE }, (_, i) => {
  const list: { to: number; sideA: number; sideB: number; d: number }[] = []
  for (let dx = -1; dx <= 1; dx++)
    for (let dy = -1; dy <= 1; dy++) {
      const x = col(i) + dx,
        y = row(i) + dy
      if ((!dx && !dy) || x < 0 || y < 0 || x >= SIZE || y >= SIZE) continue
      const to = tile(x, y)
      list.push({
        to,
        sideA: dx && dy ? tile(x, row(i)) : to,
        sideB: dx && dy ? tile(col(i), y) : to,
        d: Math.hypot(dx, dy),
      })
    }
  return list
})

export function routeFor(map: Terrain[], wear: Float64Array, from: number, goal: number, traits: Traits) {
  if (goal < 0 || goal === from) return []
  const { pressure, rules, risk, habit } = traits
  const signs = indices(map, "sign")
  const price = map.map((t, i) => {
    if (!lawn(t)) return 1
    const notice = signs.some((s) => distance(i, s) < 4) ? 1.7 : signs.length ? 0.8 : 0
    const extra = 0.12 + 0.55 * (1 - pressure) + 0.44 * risk + 0.2 * rules
    return 1 + extra * (1 - wear[i] * habit) + rules * notice
  })
  const cost = new Float64Array(map.length).fill(Infinity)
  const previous = new Int16Array(map.length).fill(-1)
  const open = new Set([from])
  const heuristic = (i: number) => {
    const dx = Math.abs(col(i) - col(goal)),
      dy = Math.abs(row(i) - row(goal))
    return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy)
  }
  cost[from] = 0
  while (open.size) {
    let at = -1,
      best = Infinity
    for (const i of open) {
      const estimate = cost[i] + heuristic(i)
      if (estimate < best) {
        at = i
        best = estimate
      }
    }
    if (at === goal) {
      const route: number[] = []
      for (let i = goal; i !== from; i = previous[i]) route.push(i)
      return route.reverse()
    }
    open.delete(at)
    for (const { to, sideA, sideB, d } of edges[at]) {
      if (!passable(map[to]) || !passable(map[sideA]) || !passable(map[sideB])) continue
      const next = cost[at] + price[to] * d
      if (next >= cost[to]) continue
      cost[to] = next
      previous[to] = at
      open.add(to)
    }
  }
  return []
}

export type Paint = { kind: "paint"; at: number; terrain: Terrain; from?: number }
export type Change = Paint | { kind: "tune"; settings: Partial<Settings> } | { kind: "extend"; count: number }
export type Event = { tick: number; group: number; change: Change }
export type Setup = { map: Terrain[]; settings: Settings; trips: number; timing: Timing }
export function setup(name: MapName, timing: Timing = "never"): Setup {
  return { map: landscape(name), settings: { ...defaults }, trips: 100, timing }
}

export class Park {
  map: Terrain[]
  wear = new Float64Array(SIZE * SIZE)
  crowd: Walker[] = []
  tick = 0
  started = 0
  finished = 0
  crossings = 0
  totalDistance = 0
  nextArrival = 0
  version = 0
  trips: number
  settings: Settings
  timing: Timing
  constructor(config: Setup) {
    this.map = config.map.slice()
    this.trips = config.trips
    this.settings = { ...config.settings }
    this.timing = config.timing
    if (this.timing === "early" && this.map[signSite] === "grass") this.map[signSite] = "sign"
  }
  get done() {
    return this.finished === this.trips
  }
  get ready() {
    return this.map.includes("start") && this.map.includes("goal")
  }
  get worn() {
    return this.wear.reduce((sum, n) => sum + Number(n > 0.15), 0)
  }
  get waiting() {
    return this.crowd.filter((w) => w.route.length === 0).length
  }
  get average() {
    return this.finished ? this.totalDistance / this.finished : 0
  }

  // Identify the closed side of a barrier, including the cells between
  // stranded walkers. Diagonal connectivity implies a cardinal way through.
  disconnected() {
    const blocked = new Set<number>()
    const queue = this.crowd.filter((w) => !w.route.length).map((w) => w.at)
    for (const i of queue) {
      if (blocked.has(i)) continue
      blocked.add(i)
      for (const { to, d } of edges[i]) {
        if (d === 1 && passable(this.map[to]) && !blocked.has(to)) queue.push(to)
      }
    }
    return blocked
  }

  private plan(w: Walker) {
    if (this.map[w.goal] !== "goal") {
      const goals = indices(this.map, "goal")
      w.goal = goals[(w.id - 1) % goals.length] ?? -1
    }
    const old = w.route[0]
    w.route = routeFor(this.map, this.wear, w.at, w.goal, w.traits)
    if (w.route[0] !== old) w.progress = 0
  }

  change(edit: Change) {
    if (edit.kind === "extend") {
      this.trips += edit.count
      return true
    }
    if (edit.kind === "tune") {
      Object.assign(this.settings, edit.settings)
      for (const w of this.crowd) w.traits = traitsFor(w.id, this.settings)
    } else {
      const { at, terrain, from } = edit
      if (!this.map[at] || this.map[at] === terrain) return false
      // Only a deliberate erase or a gate drag may remove an endpoint.
      if (gates(this.map[at]) && terrain !== "grass") return false
      if (from !== undefined) {
        if (!gates(terrain) || this.map[from] !== terrain) return false
        this.map[from] = "grass"
      }
      if (!lawn(terrain)) this.wear[at] = 0
      this.map[at] = terrain
      this.version++
    }
    for (const w of this.crowd) this.plan(w)
    return true
  }

  private arrive() {
    const starts = indices(this.map, "start"),
      goals = indices(this.map, "goal")
    const n = this.started
    const w: Walker = {
      id: n + 1,
      at: starts[n % starts.length],
      goal: goals[Math.floor(n / starts.length) % goals.length],
      route: [],
      progress: 0,
      length: 0,
      onGrass: false,
      traits: traitsFor(n + 1, this.settings),
    }
    this.plan(w)
    this.crowd.push(w)
    this.started++
    this.nextArrival = this.tick + this.settings.interval
  }

  step() {
    if (this.done) return
    if (this.ready && this.started < this.trips && this.tick >= this.nextArrival) {
      if (this.started === 50 && this.timing === "late" && this.map[signSite] === "grass") {
        this.change({ kind: "paint", at: signSite, terrain: "sign" })
      }
      this.arrive()
    }
    const decay = this.settings.growth / (100 * HZ * 16)
    for (let i = 0; i < this.wear.length; i++) this.wear[i] = Math.max(0, this.wear[i] - decay)
    this.crowd = this.crowd.filter((w) => {
      if (w.at !== w.goal) {
        const to = w.route[0]
        if (to === undefined) return true
        const d = distance(w.at, to)
        w.progress += (2.7 + w.traits.pressure * 1.5) / HZ / d
        if (w.progress < 1) return true
        w.at = to
        w.length += d
        w.progress = 0
        w.route.shift()
        if (lawn(this.map[to])) {
          this.wear[to] = Math.min(1, this.wear[to] + 0.19)
          w.onGrass = true
        }
        if (to !== w.goal) return true
      }
      this.finished++
      this.totalDistance += w.length
      if (w.onGrass) this.crossings++
      return false
    })
    this.tick++
  }
}

export function advance(park: Park, ticks: number, events: Event[] = [], cursor = 0) {
  // Replay events at tick t after step t, before the next arrival or movement.
  for (let i = 0; i < ticks; i++) {
    while (cursor < events.length && events[cursor].tick === park.tick) park.change(events[cursor++].change)
    if (park.done) break
    park.step()
  }
  while (cursor < events.length && events[cursor].tick === park.tick) park.change(events[cursor++].change)
  return cursor
}

export function replay(config: Setup, events: Event[], ticks: number) {
  const park = new Park(config)
  advance(park, ticks, events)
  return park
}
