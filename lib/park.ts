import { resident } from "./people"
// A tile is its row-major index. All times in the model are integer ticks.
export const SIZE = 20
export const HZ = 30
export const tile = (x: number, y: number) => x + y * SIZE
export const col = (i: number) => i % SIZE
export const row = (i: number) => Math.floor(i / SIZE)
export const distance = (a: number, b: number) => Math.hypot(col(a) - col(b), row(a) - row(b))
export type Terrain = "grass" | "path" | "tree" | "water" | "fence" | "sign" | "start" | "goal"
export type MapName = "fence" | "lawn" | "campus" | "blank" | "sidewalk"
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

export const defaults = {
  pressure: 50,
  rules: 50,
  risk: 50,
  habit: 75,
  growth: 40,
  interval: 21,
  sight: 3,
  social: 80,
}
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
  known: Terrain[]
  observed: Set<number>
  walked: number[]
  previous: number[]
  pause: number
  startled: boolean
  following: number
  copiedAt: number
  discoveries: number
  lastNews: string
  newsUntil: number
  sees: number[]
  heading: number
  usedExtension: boolean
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

// Small sight windows are reused for every walker. Trees and fences hide
// changes behind them, but both sides of a diagonal step remain observable.
const windows = edges.map((_, from) => {
  const near: { at: number; d: number; ray: number[] }[] = []
  for (let at = 0; at < edges.length; at++) {
    const d = distance(from, at)
    if (d > 6) continue
    const n = Math.max(Math.abs(row(at) - row(from)), Math.abs(col(at) - col(from)))
    const ray: number[] = []
    for (let k = 1; k < n; k++)
      ray.push(
        tile(
          Math.round(col(from) + ((col(at) - col(from)) * k) / n),
          Math.round(row(from) + ((row(at) - row(from)) * k) / n),
        ),
      )
    near.push({ at, d, ray })
  }
  return near
})

export function fieldOfView(map: Terrain[], from: number, radius: number) {
  if (!radius) return map.map((_, i) => i)
  const cells: number[] = []
  for (const { at, d, ray } of windows[from]) {
    if (d <= radius && !ray.some((i) => map[i] === "tree" || map[i] === "fence")) cells.push(at)
  }
  return cells
}

export const strip = (side: "inner" | "outer") =>
  Array.from({ length: 10 }, (_, x) => tile(5 + x, side === "inner" ? 6 : 4))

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
  readonly blueprint: Terrain[]
  extension = new Set<number>()
  readonly openings = new Map<number, Set<number>>()
  readonly returners = new Map<number, { known: Terrain[]; walked: number[] }>()
  firstCrossing = 0
  firstTick = -1
  enteredGrass = 0
  surprises = 0
  followers = 0
  usedExtension = 0
  trips: number
  settings: Settings
  timing: Timing
  constructor(config: Setup) {
    this.map = config.map.slice()
    this.blueprint = config.map.slice()
    this.trips = config.trips
    this.settings = { ...config.settings }
    this.timing = config.timing
    if (this.timing === "early" && this.map[signSite] === "grass")
      this.blueprint[signSite] = this.map[signSite] = "sign"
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

  private announce(w: Walker, message: string) {
    w.lastNews = message
    w.newsUntil = this.tick + HZ * 2
  }

  private plan(w: Walker) {
    if (this.map[w.goal] !== "goal") {
      const goals = indices(this.map, "goal")
      w.goal = goals[(w.id - 1) % goals.length] ?? -1
    }
    // Wear is a local cue. A walker who spots a well-used track at their
    // feet expects easier going on grass. No hidden obstacle is revealed.
    const old = w.route[0]
    const tracks = new Float64Array(this.wear.length)
    if (!this.settings.sight) tracks.set(this.wear)
    else {
      let familiarity = 0
      for (const i of w.sees) if (lawn(this.map[i])) familiarity = Math.max(familiarity, this.wear[i])
      tracks.fill(familiarity * 0.82)
      for (const i of w.sees) tracks[i] = this.wear[i]
    }
    for (const i of w.previous) tracks[i] = Math.max(tracks[i], 0.76)
    w.route = routeFor(w.known, tracks, w.at, w.goal, w.traits)
    // Only someone with no remembered way out receives directions to
    // reopened crossings. This also recovers walkers who learn of a
    // closure after the opening was made somewhere else.
    if (!w.route.length && w.goal >= 0 && w.goal !== w.at) {
      let changed = false
      for (let i = 0; i < w.known.length; i++) {
        if (!passable(w.known[i]) && passable(this.map[i])) {
          changed = true
          w.known[i] = this.map[i]
        }
      }
      if (changed) {
        w.route = routeFor(w.known, tracks, w.at, w.goal, w.traits)
        if (w.route.length) this.announce(w, "Heard about an opening.")
      }
    }
    if (w.route[0] !== old) w.progress = 0
    if (!w.route.includes(w.copiedAt)) w.following = 0
  }

  private observe(w: Walker, force = false) {
    w.sees = fieldOfView(this.map, w.at, this.settings.sight)
    let update = force,
      surprise = false,
      opportunity = false
    for (const i of w.sees) {
      w.observed.add(i)
      const before = w.known[i],
        after = this.map[i]
      if (before === after) continue
      update = true
      if (!passable(after) && w.route.includes(i)) surprise = true
      if (!passable(before) && passable(after)) opportunity = true
      w.known[i] = after
      w.discoveries++
    }
    if (update) {
      this.plan(w)
      if (surprise && this.settings.sight && !w.startled) {
        this.surprises++
        w.pause = 10 + Math.round((1 - w.traits.pressure) * 12)
        w.startled = true
        this.announce(w, "The way ahead is blocked.")
      } else if (opportunity && this.settings.sight) this.announce(w, "Found an opening.")
    }
  }

  // A visible person stepping onto a trail, a new sidewalk or a gap provides
  // evidence that the tile is useful. A follower must be able to reach it and
  // the detour has a budget. Copy only the observed step, never a whole route.
  private signal(leader: Walker, at: number) {
    if (!this.settings.social) return
    const range = this.settings.sight || defaults.sight
    const opening = this.openings.has(at)
    const fresh = this.map[at] === "path" && this.blueprint[at] !== "path"
    if (!opening && !fresh && !lawn(this.map[at])) return
    for (const peer of this.crowd) {
      if (
        peer === leader ||
        peer.goal !== leader.goal ||
        peer.goal < 0 ||
        peer.copiedAt >= 0 ||
        peer.pause ||
        peer.at === at ||
        peer.route.includes(at) ||
        distance(at, peer.goal) >= distance(peer.at, peer.goal) ||
        peer.traits.habit * this.settings.social < 32
      )
        continue
      const nearby = this.settings.sight ? peer.sees : fieldOfView(this.map, peer.at, range)
      if (!nearby.includes(at)) {
        // A person passing through an actual gap can call it out a little
        // beyond sight, if the listener is close enough to hear them.
        if (!opening || distance(peer.at, at) > range + 2) continue
        peer.known[at] = this.map[at]
      }
      if (
        !opening &&
        !fresh &&
        (peer.onGrass || peer.traits.rules > 0.68 || (peer.known.includes("sign") && peer.traits.rules > 0.3))
      )
        continue
      const seenWear = new Float64Array(this.wear.length)
      for (const i of peer.sees) seenWear[i] = this.wear[i]
      const approach = routeFor(peer.known, seenWear, peer.at, at, peer.traits)
      if (!approach.length || approach.length > range + 1) continue
      const remaining = routeFor(peer.known, seenWear, at, peer.goal, peer.traits)
      if (!remaining.length || remaining.includes(peer.at) || remaining.some((i) => approach.includes(i)))
        continue
      const route = approach.concat(remaining)
      if (peer.route.length && route.length > peer.route.length + 1) continue
      if (!opening && !fresh && !remaining.some((i) => lawn(peer.known[i]))) continue
      if (peer.route[0] !== route[0]) peer.progress = 0
      peer.route = route
      peer.following = leader.id
      peer.copiedAt = at
      this.followers++
      this.announce(peer, "Following another walker.")
    }
  }

  change(edit: Change) {
    if (edit.kind === "extend") {
      this.trips += edit.count
      return true
    }
    if (edit.kind === "tune") {
      Object.assign(this.settings, edit.settings)
      for (const w of this.crowd) {
        w.traits = traitsFor(resident(w.id) + 1, this.settings)
        this.observe(w, true)
      }
      return true
    }
    const { at, terrain, from } = edit
    const old = this.map[at]
    if (!old || old === terrain || (gates(old) && terrain !== "grass")) return false
    if (from !== undefined) {
      if (!gates(terrain) || this.map[from] !== terrain) return false
      this.map[from] = "grass"
      this.blueprint[from] = "grass"
    }
    if (!lawn(terrain)) this.wear[at] = 0
    this.map[at] = terrain
    if (terrain === "path" && (row(at) === 4 || row(at) === 6) && col(at) >= 5 && col(at) <= 14)
      this.extension.add(at)
    if (terrain !== "path") this.extension.delete(at)
    if (!passable(old) && passable(terrain)) this.openings.set(at, new Set())
    else this.openings.delete(at)
    this.version++
    const endpoint = gates(terrain) || gates(old)
    // Changes before the first arrival form the park's starting layout.
    // Entrances and destinations are always marked on the public map.
    if (!this.started || endpoint) this.blueprint[at] = terrain
    for (const w of this.crowd) {
      if (from !== undefined) w.known[from] = "grass"
      if (endpoint) w.known[at] = terrain
      this.observe(w, endpoint)
      if (!w.route.length && !passable(old) && passable(terrain)) this.plan(w)
    }
    return true
  }

  private arrive() {
    const starts = indices(this.map, "start"),
      goals = indices(this.map, "goal")
    const n = this.started
    const at = starts[n % starts.length]
    const prior = this.returners.get(resident(n + 1))
    const known = (prior?.known ?? this.blueprint).slice()
    if (prior)
      for (let i = 0; i < known.length; i++) if (gates(known[i]) || gates(this.map[i])) known[i] = this.map[i]
    const w: Walker = {
      id: n + 1,
      at,
      goal: goals[Math.floor(n / starts.length) % goals.length],
      route: [],
      progress: 0,
      length: 0,
      onGrass: false,
      known,
      observed: new Set(),
      walked: [at],
      previous: prior?.walked ?? [],
      pause: 0,
      startled: false,
      following: 0,
      copiedAt: -1,
      discoveries: 0,
      lastNews: "",
      newsUntil: 0,
      sees: [],
      heading: 1,
      usedExtension: false,
      traits: traitsFor(resident(n + 1) + 1, this.settings),
    }
    this.observe(w, true)
    this.crowd.push(w)
    this.started++
    this.nextArrival = this.tick + this.settings.interval
  }

  step() {
    if (this.done) return
    if (this.ready && this.started < this.trips && this.tick >= this.nextArrival) {
      if (this.started === 50 && this.timing === "late" && this.map[signSite] === "grass")
        this.change({ kind: "paint", at: signSite, terrain: "sign" })
      this.arrive()
    }
    const decay = this.settings.growth / (100 * HZ * 16)
    for (let i = 0; i < this.wear.length; i++) this.wear[i] = Math.max(0, this.wear[i] - decay)
    const moved: Walker[] = []
    this.crowd = this.crowd.filter((w) => {
      if (w.at !== w.goal) {
        if (w.pause > 0) {
          w.pause--
          return true
        }
        const to = w.route[0]
        if (to === undefined) return true
        const d = distance(w.at, to)
        w.progress += (2.7 + w.traits.pressure * 1.5) / HZ / d
        if (w.progress < 1) return true
        w.heading = Math.sign(col(to) - col(w.at)) || w.heading
        w.at = to
        if (to === w.copiedAt) w.following = 0
        w.walked.push(to)
        this.openings.get(to)?.add(w.id)
        w.length += d
        w.progress = 0
        w.route.shift()
        if (lawn(this.map[to])) {
          this.wear[to] = Math.min(1, this.wear[to] + 0.19)
          if (!w.onGrass) {
            this.enteredGrass++
            if (!this.firstCrossing) {
              this.firstCrossing = w.id
              this.firstTick = this.tick + 1
            }
            w.onGrass = true
          }
        }
        if (!w.usedExtension && this.map[to] === "path" && this.extension.has(to)) {
          w.usedExtension = true
          this.usedExtension++
        }
        if (to !== w.goal) {
          this.observe(w)
          moved.push(w)
          return true
        }
      }
      this.returners.set(resident(w.id), { known: w.known, walked: w.walked })
      this.finished++
      this.totalDistance += w.length
      if (w.onGrass) this.crossings++
      return false
    })
    for (const w of moved) this.signal(w, w.at)
    this.tick++
  }
}

export function advance(park: Park, ticks: number, events: Event[] = [], cursor = 0) {
  // Replay events at tick t after step t, before the next arrival or movement.
  for (let i = 0; i < ticks; i++) {
    while (cursor < events.length && events[cursor].tick === park.tick) park.change(events[cursor++].change)
    // In a counterfactual replay a faster cohort can finish before the
    // recorded edit that starts the next one. Keep that edit on the clock.
    if (park.done) {
      if (cursor === events.length) break
      park.tick++
    } else park.step()
  }
  while (cursor < events.length && events[cursor].tick === park.tick) park.change(events[cursor++].change)
  return cursor
}

export function replay(config: Setup, events: Event[], ticks: number) {
  const park = new Park(config)
  advance(park, ticks, events)
  return park
}
