import { gates, type Park, type Walker } from "./park"
import { grid } from "./grid"
import { pavedRuns } from "./paving"
import { landmarks, ballField } from "./landmarks"
import { referenceFor, footfalls, MIN_TRIPS } from "./comparison"

export const W = 360,
  H = 200
export function position(w: Walker) {
  const size = Math.sqrt(w.known.length)
  const X = (i: number) => (i % size) * 18 + 9,
    Y = (i: number) => Math.floor(i / size) * 10 + 5
  const next = w.retreat?.to ?? w.route[0] ?? w.at,
    progress = w.retreat?.progress ?? w.progress
  return { x: X(w.at) + (X(next) - X(w.at)) * progress, y: Y(w.at) + (Y(next) - Y(w.at)) * progress }
}

const coats = ["#f1b34f", "#de6545", "#f2ebc4", "#91bdeb", "#b68ce2", "#ed869c"]
export function walkerArt(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  id: number,
  phase: number,
  face: number,
) {
  const n = (id - 1) % 100
  const skin = ["#d89760", "#ffcc8f", "#9d603f", "#efb678", "#674c38"][n % 5]
  const hair = ["#c0c0c0", "#73482c", "#412f28", "#936844", "#263346", "#47382e", "#d59750"][n % 7]
  const shirt = coats[(n + 1) % coats.length]
  const stride = [0, 1, 0, -1][phase % 4]
  const bob = stride ? 0 : -1
  g.save()
  g.translate(Math.round(x), Math.round(y))
  g.scale(face, 1)
  function box(u: number, v: number, width: number, height: number, c: string) {
    g.fillStyle = c
    g.fillRect(u, v, width, height)
  }
  box(-4, -1, 9, 2, "#263c3780")
  box(-2 - stride, -4, 2, 4, "#263346")
  box(1 + stride, -4, 2, 4, "#303d51")
  box(1 + stride, -1, 3, 1, "#412f28")
  box(-2 - stride, -1, 3, 1, "#412f28")
  g.translate(0, bob)
  box(-3, -10, 6, 7, "#263346")
  box(-2, -9, 5, 5, shirt)
  box(-2, -9, 4, 1, "#fff0ce")
  if (n % 3 !== 0) {
    box(-4, -9, 3, 5, "#47382e")
    box(-4, -8, 2, 3, n % 2 ? "#996740" : "#377551")
    box(-4, -8, 2, 1, "#d59750")
  }
  box(-2, -14, 5, 5, skin)
  box(-3, -15, 6, 2, hair)
  box(-3, -13, 2, 3, hair)
  if (n % 4 === 0) box(-4, -13, 2, 4, hair)
  if (n % 4 === 1) {
    box(-4, -15, 2, 3, hair)
    box(-5, -14, 2, 2, hair)
  }
  box(2, -12, 1, 1, "#263346")
  if (n % 3 === 2) {
    box(-3, -16, 6, 3, shirt)
    box(-3, -14, 8, 1, "#263346")
  }
  if (n % 5 === 0) {
    box(0, -12, 4, 1, "#263346")
    box(1, -11, 2, 1, "#fff0ce")
  }
  box(-1 - stride, -8, 2, 3, shirt)
  box(-1 - stride, -6, 2, 2, skin)
  g.restore()
}

// The study's pixel brushes draw a cached terrain layer. Movement and wear
// are separate passes so a paint stroke never advances the simulation.
export function renderer(canvas: HTMLCanvasElement) {
  let SIZE = 20,
    W = 360,
    H = 200
  const col = (i: number) => i % SIZE,
    row = (i: number) => Math.floor(i / SIZE),
    tile = (x: number, y: number) => x + y * SIZE
  const X = (i: number) => col(i) * 18 + 9,
    Y = (i: number) => row(i) * 10 + 5
  const scene = canvas.getContext("2d")!
  const terrain = document.createElement("canvas")
  terrain.width = W
  terrain.height = H
  let g = terrain.getContext("2d")!,
    seed = 31
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const pick = <T>(a: T[]) => a[Math.floor(rand() * a.length)]
  const rect = (x: number, y: number, w: number, h: number, c: string) => {
    g.fillStyle = c
    g.fillRect(Math.round(x), Math.round(y), w, h)
  }
  function oval(x: number, y: number, w: number, h: number, c: string) {
    for (let j = -h; j <= h; j++) {
      const r = Math.round(w * Math.sqrt(1 - (j * j) / (h * h + 0.01)))
      rect(x - r, y + j, 2 * r + 1, 1, c)
    }
  }
  const turf = ["#558242", "#668f41", "#759d50", "#659143", "#608a40"]
  function meadow() {
    rect(0, 0, W, H, "#668f41")
    for (let j = 0; j < (580 * SIZE * SIZE) / 400; j++)
      oval(
        rand() * (W + 4),
        rand() * (H + 1),
        Math.round(rand() * 13) + 2,
        Math.round(rand() * 6) + 1,
        pick(turf),
      )
    for (let j = 0; j < (5300 * SIZE * SIZE) / 400; j++) {
      const x = rand() * W,
        y = rand() * H
      rect(x, y, rand() < 0.75 ? 1 : 2, 1, pick(["#9cb858", "#436f3c", "#82aa50", "#739d47", "#508241"]))
      if (rand() < 0.08) {
        rect(x, y - 1, 1, 2, "#abc460")
        rect(x + 2, y, 1, 1, "#c0cb62")
      }
    }
    function flower(x: number, y: number) {
      rect(x, y, 1, 3, "#38693a")
      rect(x - 1, y, 3, 1, pick(["#fae4b6", "#eea954", "#ffd874"]))
      rect(x, y - 1, 1, 2, "#ffeab6")
    }
    for (let i = 0; i < (35 * SIZE * SIZE) / 400; i++) {
      const x = rand() * (W - 10),
        y = rand() * (H - 11)
      for (let j = 0; j < 3; j++) flower(x + rand() * 12, y + rand() * 8)
    }
  }
  function fir(x: number, y: number, s: number) {
    const c = pick([
      ["#173e31", "#23573a", "#35804a", "#699b4b"],
      ["#193f38", "#285e42", "#377551", "#649864"],
      ["#173f31", "#2d633d", "#458342", "#86ae4e"],
    ])
    const w = Math.round(9 * s)
    oval(x + 4, y - 1, w, Math.round(4 * s), "#345b35")
    rect(x - 2, y - 10, 5, 11, "#3c3a2b")
    rect(x - 1, y - 9, 2, 9, "#936844")
    for (let i = 0; i < 3; i++) {
      const width = Math.round(w * (1 - i * 0.19)),
        base = y - 5 - Math.round(i * 6 * s)
      for (let j = 0; j <= width + 4; j++) {
        const a = Math.floor(width * (1 - j / (width + 4))),
          yy = base - j
        rect(x - a - 1, yy, 2 * a + 3, 1, c[0])
        rect(x - a, yy, Math.max(1, a + Math.floor(a * 0.5)), 1, c[1])
        if (j > 2) rect(x - a, yy, Math.max(1, a), 1, c[2])
        if (j > 3 && rand() > 0.2) rect(x - a, yy, 1 + Math.floor(rand() * 2), 1, c[3])
      }
    }
  }
  function oak(x: number, y: number, s: number) {
    const c = pick([
      ["#254f2c", "#477134", "#6c9d38", "#a2ba4c"],
      ["#154232", "#386b38", "#599341", "#8db947"],
      ["#304f2f", "#688133", "#95a63c", "#c3c557"],
    ])
    const w = Math.round(10 * s)
    oval(x + 5, y - 1, w + 2, Math.round(4 * s), "#385f33")
    rect(x - 2, y - 10, 5, 11, "#493c29")
    rect(x - 2, y - 10, 2, 10, "#996740")
    for (const [dx, dy, k] of [
      [0, -12, 1],
      [-6, -11, 0.62],
      [5, -13, 0.72],
      [1, -18, 0.8],
      [-4, -18, 0.57],
    ]) {
      const u = x + dx * s,
        v = y + dy * s,
        r = Math.round(w * k)
      oval(u, v, r, r - 1, c[0])
      oval(u - 1, v - 2, r - 1, r - 2, c[1])
      oval(u - 2, v - 3, r - 2, r - 3, c[2])
      for (let t = 0; t < 12; t++) rect(u - r * 0.6 + rand() * r, v - r + rand() * r * 0.55, 2, 1, c[3])
    }
  }
  function bench(x: number, y: number) {
    rect(x + 1, y + 3, 18, 3, "#4c6838")
    rect(x + 2, y - 3, 2, 9, "#47382e")
    rect(x + 13, y - 3, 2, 9, "#47382e")
    for (const t of [-3, 0, 2]) {
      rect(x, y + t, 17, 2, "#73482c")
      rect(x, y + t, 16, 1, "#d59750")
    }
  }
  function lamp(x: number, y: number) {
    oval(x + 2, y, 4, 1, "#3a6134")
    rect(x - 1, y - 14, 2, 15, "#263c37")
    rect(x - 2, y - 1, 4, 2, "#293830")
    rect(x - 3, y - 18, 6, 6, "#304336")
    rect(x - 2, y - 17, 4, 4, "#ffe2a0")
    rect(x - 1, y - 19, 2, 1, "#293830")
  }
  function sign(x: number, y: number) {
    oval(x + 3, y, 6, 2, "#4b6233")
    rect(x - 1, y - 19, 3, 19, "#573e27")
    rect(x - 1, y - 17, 1, 16, "#c18651")
    rect(x - 9, y - 24, 19, 16, "#423928")
    rect(x - 8, y - 23, 17, 14, "#fff0ce")
    oval(x, y - 17, 6, 6, "#b54335")
    oval(x, y - 17, 4, 4, "#fff0ce")
    for (let i = -4; i < 5; i++) rect(x + i - 1, y - 17 + i, 3, 2, "#b54335")
  }

  function bake(p: Park) {
    const map = p.map
    if (SIZE !== p.size) {
      SIZE = p.size
      W = canvas.width = terrain.width = 18 * SIZE
      H = canvas.height = terrain.height = 10 * SIZE
    }
    g = terrain.getContext("2d")!
    seed = 31
    meadow()
    if (p.name === "trinity") {
      for (const [u, v] of [
        [5, 12],
        [16, 6],
        [21, 6],
      ]) {
        if (map[tile(u, v)] === "grass") ballField(X(tile(u, v)), Y(tile(u, v)), rect, oval)
      }
    }

    // Distance to the bank in tile space keeps isolated water editable.
    const water = (x: number, y: number) =>
      x >= 0 && y >= 0 && x < SIZE && y < SIZE && map[tile(x, y)] === "water"
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const u = (x + Math.sin(y / 4) * 1.5) / 18,
          v = (y + Math.sin(x / 5) * 1.1) / 10
        const a = Math.floor(u),
          b = Math.floor(v)
        if (!water(a, b)) continue
        let d = 2
        for (let m = a - 2; m <= a + 2; m++)
          for (let n = b - 2; n <= b + 2; n++) {
            if (!water(m, n) && m >= 0 && n >= 0 && m < SIZE && n < SIZE)
              d = Math.min(d, Math.hypot(Math.max(0, m - u, u - m - 1), Math.max(0, n - v, v - n - 1)))
          }
        d += rand() * 0.09 + Math.sin(x / 7 + y / 4) * 0.06
        const c =
          d < 0.08
            ? "#385f31"
            : d < 0.19
              ? "#aab55b"
              : d < 0.28
                ? "#8c9358"
                : d < 0.42
                  ? "#609995"
                  : d < 0.62
                    ? "#45989d"
                    : d < 0.98
                      ? "#398694"
                      : "#2a7587"
        rect(x, y, 1, 1, c)
        if (d > 0.6 && rand() < 0.02)
          rect(x, y, Math.round(rand() * 4) + 1, 1, pick(["#76b9b0", "#3e97aa", "#5babb1"]))
        if (d < 0.1 && rand() < 0.12) rect(x, y - 4, 1, 5, "#9fbb4d")
        if (d > 1 && rand() < 0.0018) {
          oval(x, y, 3, 1, "#236464")
          oval(x, y - 1, 2, 1, "#88b449")
          rect(x + 1, y - 1, 1, 1, "#407d59")
        }
      }

    const park = p.name === "trinity" || p.name === "central"
    const paved = (i: number) => map[i] === "path" || gates(map[i])
    const road: number[][] = []
    // Smooth the centre of each walk without moving its endpoints. The
    // stroke still covers every tile a walker uses, including on a bend.
    for (const run of pavedRuns(p)) {
      const points = run.map((i, j) => {
        if (!j || j === run.length - 1 || gates(map[i])) return [X(i), Y(i)]
        const a = run[j - 1],
          b = run[j + 1]
        return [(X(a) + 2 * X(i) + X(b)) / 4, (Y(a) + 2 * Y(i) + Y(b)) / 4]
      })
      points.forEach(([x, y], j) => {
        const [left, top] = points[j - 1] ?? [x, y]
        const [right, bottom] = points[j + 1] ?? [x, y]
        const steps = Math.max(1, Math.ceil(Math.hypot(right - left, bottom - top) / 2))
        for (let k = 0; k <= steps; k++) {
          const t = k / steps,
            u = 1 - t
          road.push([
            x + (u * u * (left - x) + t * t * (right - x)) / 2,
            y + (u * u * (top - y) + t * t * (bottom - y)) / 2,
          ])
        }
      })
    }
    for (const [r, c, dy] of [
      [9, "#496d34", 2],
      [9, "#99a15d", 0],
      [8, "#716852", 0],
      [7, "#d4cbab", 0],
      [6, "#b4ae94", 0],
    ] as const) {
      const radius = park ? r - 2 : r
      for (const [x, y] of road) oval(x, y + dy, radius, radius - (park ? 1 : 2), c)
    }
    seed = 28
    road.forEach(([x, y], i) => {
      if (i % 14 === 0) {
        const [u, v] = road[i + 1] || [x + 1, y]
        const length = Math.hypot(u - x, v - y)
        if (length > 0 && length < 2) {
          for (let k = -3; k <= 3; k++)
            rect(x - ((y - v) * k) / length, y + ((x - u) * k) / length, 1, 1, "#999580")
        }
      }
      if (rand() < 0.65)
        rect(x + rand() * 4 - 2, y + rand() * 6 - 3, rand() < 0.5 ? 2 : 1, 1, pick(["#cac4a6", "#9e9a87"]))
    })
    landmarks(p, rect, oval)
    if (p.name === "central" && map[tile(20, 14)] === "path" && map[tile(21, 14)] === "path") {
      for (const v of [136, 152]) {
        rect(349, v, 54, 4, "#47382e")
        for (let x = 350; x < 400; x += 5) rect(x, v, 4, 3, "#d4cbab")
        for (const x of [349, 398]) rect(x, v - 3, 5, 7, "#999580")
      }
    }
    map.forEach((t, i) => {
      const x = X(i),
        y = Y(i)
      seed = (i + 1) * 1021
      if (t === "tree") {
        const dense = map[i - SIZE] === "tree" || map[i + SIZE] === "tree"
        const edge = SIZE > 20 && (row(i) >= SIZE - 2 || (p.name === "trinity" && row(i) === 1))
        const besideWalk = SIZE > 20 && (paved(i - SIZE) || paved(i - 2 * SIZE))
        const s = edge ? 0.45 : besideWalk ? 0.52 : dense ? 1 + rand() * 0.5 : 0.84
        const type = rand() < 0.51 || (besideWalk && paved(i - SIZE)) ? fir : oak
        type(Math.round(x + rand() * 6 - 3), y + 4, s)
        if (!edge && !besideWalk && dense && rand() < 0.5) fir(x + 7, y + 2, 0.75)
      }
      if (t === "grass" && map[i + SIZE] === "path") {
        // Furnish straight verges, never a bend, landmark or gate.
        if (
          SIZE > 20 &&
          (map[i + SIZE - 1] !== "path" ||
            map[i + SIZE + 1] !== "path" ||
            map[i - SIZE] !== "grass" ||
            map[i - 2 * SIZE] !== "grass")
        )
          return
        if ((park ? [9, 11, 14, 19, 25] : [6, 11, 13]).includes(col(i))) bench(x - 8, y - 2)
        if ([3, 8, 16].includes(col(i))) lamp(x, y)
      }
    })
    // Keep flags visible above foliage, even at the southern boundary.
    map.forEach((t, i) => {
      const x = X(i),
        y = Y(i)
      if (gates(t)) {
        const flag = t === "start" ? "#91bdeb" : "#f1b34f"
        const top = y < 20 ? y + 17 : y - 18
        rect(x - 1, Math.min(top, y), 2, 18, "#263c37")
        rect(x - 5, top - 3, 11, 9, "#263c37")
        rect(x - 4, top - 2, 9, 7, flag)
        if (t === "goal") {
          rect(x - 2, top, 2, 2, "#412f28")
          rect(x, top + 2, 2, 2, "#412f28")
          rect(x + 2, top, 2, 2, "#412f28")
        } else {
          rect(x - 2, top + 1, 5, 1, "#263346")
          rect(x, top - 1, 1, 5, "#263346")
          rect(x + 1, top, 1, 3, "#263346")
        }
      }
    })
  }

  function barrier(p: Park, i: number) {
    const x = X(i),
      y = Y(i)
    const vertical = p.map[i - SIZE] === "fence" || p.map[i + SIZE] === "fence"
    const horizontal =
      (col(i) > 0 && p.map[i - 1] === "fence") || (col(i) < SIZE - 1 && p.map[i + 1] === "fence")
    oval(x + 2, y, vertical ? 4 : 9, 2, "#385f33")
    for (const off of [-7, -3]) {
      if (!vertical || horizontal) {
        rect(x - 9, y + off, 18, 4, "#47382e")
        rect(x - 9, y + off + 1, 18, 2, "#d59750")
      }
      if (vertical) {
        rect(x - 2, y + off - 4, 5, 11, "#47382e")
        rect(x - 1, y + off - 4, 3, 11, "#d59750")
      }
    }
    for (const a of vertical ? [x] : [x - 7, x + 7]) {
      rect(a - 2, y - 10, 5, 12, "#47382e")
      rect(a - 1, y - 9, 3, 10, "#996740")
      rect(a - 1, y - 9, 3, 2, "#ffe2a0")
    }
  }

  let current: Park | undefined,
    version = -1
  return (p: Park, hover: number, selected: number, still: boolean, heat: boolean, compare = false) => {
    if (current !== p || version !== p.version) {
      bake(p)
      current = p
      version = p.version
    }
    g = scene
    g.drawImage(terrain, 0, 0)
    // A trail runs to the edges people crossed. Do not join neighbouring
    // worn cells when the visits belong to different walks.
    p.wear.forEach((wear, i) => {
      if (wear <= 0) return
      const x = X(i),
        y = Y(i)
      const exits = grid(SIZE).edges[i].flatMap(({ to }) => {
        const hits = p.steps.get(Math.min(i, to) * p.map.length + Math.max(i, to))
        if (!hits) return []
        const dx = X(to) - x,
          dy = Y(to) - y
        return [{ dx, dy, length: dx * dx + dy * dy, hits }]
      })
      seed = 19 + i * 315
      for (let dx = -9; dx < 9; dx++) {
        for (let dy = -5; dy < 5; dy++) {
          let strength = 0
          for (const step of exits) {
            const t = Math.max(0, Math.min(0.5, (dx * step.dx + dy * step.dy) / step.length))
            const radius = Math.sqrt((dx - t * step.dx) ** 2 + (dy - t * step.dy) ** 2)
            const depth = Math.min(wear, step.hits * 0.19)
            strength = Math.max(strength, depth * 1.6 - radius / 4)
          }
          if (rand() > strength) continue
          const shade = rand() * 0.5 - strength
          rect(
            x + dx,
            y + dy,
            1,
            1,
            shade > 0.12 ? "#92954b" : shade > -0.2 ? "#ad9257" : shade > -0.85 ? "#c19658" : "#dfb676",
          )
        }
      }
    })
    if (p.waiting) {
      for (const i of p.disconnected()) rect(X(i) - 9, Y(i) - 5, 18, 10, "#de654544")
    }
    if (heat) {
      rect(0, 0, W, H, "#14141499")
      p.wear.forEach((n, i) => {
        if (n > 0) rect(X(i) - 9, Y(i) - 5, 18, 10, n > 0.7 ? "#fff0ce" : n > 0.35 ? "#f1b34f" : "#ad9257")
      })
    }
    p.map.forEach((t, i) => {
      if (t === "fence") barrier(p, i)
      if (t === "sign") sign(X(i), Math.max(24, Y(i)))
    })
    if (!still && !heat) {
      // Ripples stay inside water, including ponds painted by the visitor.
      p.map.forEach((t, i) => {
        if (t !== "water" || i % 4 !== 1) return
        const cycle = (p.tick + i * 19) % 84
        if (cycle > 45) return
        rect(X(i) - 4 + cycle / 8, Y(i), cycle < 20 ? 3 : 5, 1, "#76b9b0")
        rect(X(i) - 3 + cycle / 8, Y(i) + 2, 2, 1, "#45989d")
      })
    }
    if (p.name === "plaza" && p.map[tile(15, 16)] === "water") {
      const x = 288,
        y = 165
      oval(x, y, 19, 6, "#76b9b0")
      oval(x, y, 14, 4, "#398694")
      oval(x, y, 8, 3, "#d4cbab")
      rect(x - 2, y - 12, 5, 12, "#d4cbab")
      oval(x, y - 12, 10, 3, "#716852")
      oval(x, y - 13, 9, 2, "#76b9b0")
      for (let j = 0; j < 17; j++)
        for (const sign of [-1, 1]) {
          const h = ((j - 6) * (j - 6)) / 4
          rect(
            x + j * sign,
            y - 24 + h,
            2,
            2,
            still || (((p.tick / 3 - j) % 3) + 3) % 3 > 1 ? "#76b9b0" : "#fff0ce",
          )
        }
    }
    const ref = compare && referenceFor(p.name)
    if (ref) {
      rect(0, 0, W, H, "#14141499")
      const counts = footfalls(p)
      // Connect only steps taken by walkers. Neighbouring busy tiles can
      // belong to separate routes, especially around a wall or the pond.
      const links = [...p.steps.keys()].map((key) => [Math.floor(key / p.map.length), key % p.map.length])
      for (const [width, color] of [
        [11, "#47382e"],
        [9, "#f1b34f"],
        [5, "#ffd874"],
      ] as const) {
        scene.strokeStyle = color
        scene.lineJoin = "round"
        scene.lineCap = "round"
        scene.lineWidth = width
        scene.beginPath()
        for (const [a, b] of links) {
          if (counts[a] < MIN_TRIPS || counts[b] < MIN_TRIPS) continue
          scene.moveTo(X(a), Y(a))
          scene.lineTo(X(b), Y(b))
        }
        scene.stroke()
      }
      counts.forEach((n, i) => {
        if (n >= MIN_TRIPS) oval(X(i), Y(i), 4, 3, "#ffd874")
      })
      // Outline the reference even over bright trails and pavement.
      for (const { tiles } of ref.rows) {
        tiles.forEach((at, index) => {
          const prev = tiles[index - 1] ?? at
          for (let k = 0; k < 12; k++) {
            const x = X(prev) + ((X(at) - X(prev)) * k) / 12,
              y = Y(prev) + ((Y(at) - Y(prev)) * k) / 12
            rect(x - 2, y - 2, 5, 5, "#263346")
          }
        })
        for (let j = 0; j < tiles.length; j++) {
          const at = tiles[j],
            prev = tiles[j - 1] ?? at
          for (let k = 0; k < 12; k++) {
            if (k % 6 >= 4) continue
            rect(
              X(prev) + ((X(at) - X(prev)) * k) / 12 - 1,
              Y(prev) + ((Y(at) - Y(prev)) * k) / 12 - 1,
              3,
              3,
              "#91bdeb",
            )
          }
        }
      }
    }
    const chosen = p.crowd.find((w) => w.id === selected)
    if (chosen) {
      const visible = new Set(chosen.sees)
      p.map.forEach((_, i) => {
        if (!visible.has(i))
          rect(X(i) - 9, Y(i) - 5, 18, 10, chosen.observed.has(i) ? "#14141455" : "#14141499")
      })
      for (const i of chosen.route) {
        oval(X(i), Y(i), 2, 2, "#263c37")
        oval(X(i), Y(i), 1, 1, "#fff0ce")
      }
      for (const i of chosen.observed) {
        if (chosen.known[i] === "fence") rect(X(i) - 2, Y(i) - 4, 4, 2, "#f1b34f")
      }
    }
    const sorted = p.crowd.slice().sort((a, b) => position(a).y - position(b).y)
    for (const w of sorted) {
      const { x, y } = position(w)
      const waiting = !w.route.length
      const turning = w.pause > 0
      if (w === chosen || waiting) oval(x, y, 6, 3, w === chosen ? "#fff0ce" : "#de6545")
      const direction = w.route.length ? Math.sign(X(w.route[0]) - X(w.at)) || w.heading : w.heading
      const face = turning && w.pause % 10 > 4 ? -direction : direction
      const phase = still || waiting || turning ? 1 : Math.floor((w.length + w.progress) * 3) + w.id
      walkerArt(g, x, y, w.id, phase, face)
      const first = w.id === p.firstCrossing && p.tick - p.firstTick < 100
      if (w === chosen || first) {
        const dy = still ? 0 : Math.round(Math.sin(p.tick / 5))
        for (let k = 0; k < 5; k++) {
          rect(x - 5 + k, y - 26 + dy + k, 11 - 2 * k, 1, "#263346")
          rect(x - 4 + k, y - 26 + dy + k, 9 - 2 * k, 1, "#ffd874")
        }
      } else if (turning || (w.following && p.tick < w.newsUntil)) {
        const top = Math.max(0, y - 30)
        rect(x - 5, top, 11, 11, "#263346")
        rect(x - 4, top + 1, 9, 9, "#fff0ce")
        rect(x - 1, top + 11, 3, 2, "#263346")
        if (turning) {
          rect(x - 1, top + 2, 2, 4, "#b54335")
          rect(x - 1, top + 7, 2, 1, "#b54335")
        } else {
          rect(x - 3, top + 5, 6, 1, "#38693a")
          for (let k = 0; k < 3; k++) rect(x + k * direction, top + 3 + k, 1, 5 - 2 * k, "#38693a")
        }
      }
    }
    if (hover >= 0) {
      const x = X(hover) - 9,
        y = Y(hover) - 5
      rect(x, y, 18, 10, "#fff0ce44")
      g.strokeStyle = "#fff0ce"
      g.strokeRect(x + 0.5, y + 0.5, 17, 9)
    }
  }
}
