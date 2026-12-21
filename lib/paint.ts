import { col, row, tile, gates, passable, SIZE, type Park, type Walker } from "./park"

export const W = 360,
  H = 200
const X = (i: number) => col(i) * 18 + 9
const Y = (i: number) => row(i) * 10 + 5
export function position(w: Walker) {
  const next = w.route[0] ?? w.at
  return { x: X(w.at) + (X(next) - X(w.at)) * w.progress, y: Y(w.at) + (Y(next) - Y(w.at)) * w.progress }
}

// The study's pixel brushes draw a cached terrain layer. Movement and wear
// are separate passes so a paint stroke never advances the simulation.
export function renderer(canvas: HTMLCanvasElement) {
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
  const coat = ["#f1b34f", "#de6545", "#f2ebc4", "#91bdeb", "#b68ce2", "#ed869c"]
  const turf = ["#558242", "#668f41", "#759d50", "#659143", "#608a40"]
  function meadow() {
    rect(0, 0, 360, 200, "#668f41")
    for (let j = 0; j < 580; j++)
      oval(rand() * 364, rand() * 201, Math.round(rand() * 13) + 2, Math.round(rand() * 6) + 1, pick(turf))
    for (let j = 0; j < 5300; j++) {
      const x = rand() * 360,
        y = rand() * 200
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
    for (let i = 0; i < 35; i++) {
      const x = rand() * 350,
        y = rand() * 189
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
  function person(x: number, y: number, i: number, step: number) {
    x = Math.round(x)
    y = Math.round(y)
    const a = step % 2,
      shirt = coat[i % coat.length],
      skin = ["#d89760", "#ffcc8f", "#9d603f", "#efb678"][i % 4]
    oval(x + 1, y, 4, 1, "#3d5039")
    rect(x - 2 - a, y - 4, 2, 4, "#263346")
    rect(x + a, y - 4, 2, 4, "#303d51")
    rect(x - 3, y - 9, 6, 6, "#263e34")
    rect(x - 2, y - 9, 5, 5, shirt)
    rect(x - 4, y - 8, 2, 4, "#674c38")
    rect(x - 2, y - 13, 5, 5, skin)
    rect(x - 3, y - 14, 6, 2, "#412f28")
    rect(x - 3, y - 12, 2, 3, "#503528")
    rect(x + 2, y - 11, 1, 1, "#312f2d")
    if (i % 3 === 0) {
      rect(x - 3, y - 15, 6, 2, shirt)
      rect(x - 3, y - 13, 8, 1, shirt)
    }
    rect(x + a, y - 7, 2, 3, skin)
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
    g = terrain.getContext("2d")!
    seed = 31
    meadow()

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

    const paved = (i: number) => map[i] === "path" || gates(map[i])
    const road: number[][] = []
    map.forEach((_, i) => {
      if (!paved(i)) return
      road.push([X(i), Y(i)])
      for (const j of [i + 1, i + SIZE - 1, i + SIZE, i + SIZE + 1]) {
        if (!paved(j) || Math.abs(col(j) - col(i)) > 1) continue
        if (col(i) !== col(j) && row(i) !== row(j)) {
          const a = tile(col(i), row(j)),
            b = tile(col(j), row(i))
          if (paved(a) || paved(b) || !passable(map[a]) || !passable(map[b])) continue
        }
        for (let k = 1; k < 18; k++)
          road.push([X(i) + ((X(j) - X(i)) * k) / 18, Y(i) + ((Y(j) - Y(i)) * k) / 18])
      }
    })
    for (const [r, c, dy] of [
      [9, "#496d34", 2],
      [9, "#99a15d", 0],
      [8, "#716852", 0],
      [7, "#d4cbab", 0],
      [6, "#b4ae94", 0],
    ] as const) {
      for (const [x, y] of road) oval(x, y + dy, r, r - 2, c)
    }
    seed = 28
    road.forEach(([x, y], i) => {
      if (i % 14 === 0) {
        const [u, v] = road[i + 1] || [x + 1, y]
        if (Math.abs(x - u) + Math.abs(y - v) < 2) {
          for (let k = -4; k <= 4; k++) rect(x - (y - v) * k, y + (x - u) * k, 1, 1, "#999580")
        }
      }
      if (rand() < 0.75)
        rect(x + rand() * 4 - 2, y + rand() * 8 - 4, rand() < 0.5 ? 2 : 1, 1, pick(["#cac4a6", "#9e9a87"]))
    })
    map.forEach((t, i) => {
      const x = X(i),
        y = Y(i)
      seed = (i + 1) * 1021
      if (t === "tree") {
        const dense = map[i - 20] === "tree" || map[i + 20] === "tree"
        const s = dense ? 1 + rand() * 0.5 : 0.84
        const type = rand() < 0.51 ? fir : oak
        type(Math.round(x + rand() * 6 - 3), y + 4, s)
        if (dense && rand() < 0.5) fir(x + 7, y + 2, 0.75)
      }
      if (t === "grass" && map[i + 20] === "path" && [6, 11, 13].includes(col(i))) bench(x - 8, y - 2)
      if (t === "grass" && map[i + 20] === "path" && [3, 8, 16].includes(col(i))) lamp(x, y)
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
    const vertical = p.map[i - 20] === "fence" || p.map[i + 20] === "fence"
    const horizontal = (col(i) > 0 && p.map[i - 1] === "fence") || (col(i) < 19 && p.map[i + 1] === "fence")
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
  return (p: Park, hover: number, selected: number, still: boolean, heat: boolean) => {
    if (current !== p || version !== p.version) {
      bake(p)
      current = p
      version = p.version
    }
    g = scene
    g.drawImage(terrain, 0, 0)
    p.wear.forEach((wear, i) => {
      if (wear <= 0) return
      const x = X(i),
        y = Y(i)
      seed = 19 + i * 315
      // Steer worn strips into adjacent worn tiles on the campus diagonals.
      const bend = (dir: number) => {
        if (col(i) + dir < 0 || col(i) + dir >= SIZE) return 0
        if (p.wear[i + dir] > 0.15) return 0
        if (p.wear[i + dir - SIZE] > 0.15) return -5
        if (p.wear[i + dir + SIZE] > 0.15) return 5
        return 0
      }
      const left = bend(-1),
        right = bend(1)
      for (let dx = -9; dx < 9; dx++) {
        const shift = Math.sin((x + dx) / 16) * 1.1 + ((dx < 0 ? left : right) * Math.abs(dx)) / 9
        for (let dy = -9; dy <= 9; dy++) {
          const edge = Math.abs(dy - shift) / 5
          const n = rand(),
            z = rand()
          if (n > wear * 1.62 - edge) continue
          if (Math.abs(dy) > 4 && !p.wear[i + Math.sign(dy) * SIZE]) continue
          const shade = edge + z * 0.5 - wear
          rect(
            x + dx,
            y + dy,
            1,
            1,
            shade > 0.27 ? "#92954b" : shade > 0.04 ? "#ad9257" : shade > -0.34 ? "#c19658" : "#dfb676",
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
    const chosen = p.crowd.find((w) => w.id === selected)
    if (chosen) for (const i of chosen.route) oval(X(i), Y(i), 2, 1, "#fff0ce")
    for (const w of p.crowd) {
      const { x, y } = position(w)
      if (w === chosen || !w.route.length) oval(x, y, 6, 3, w === chosen ? "#fff0ce" : "#de6545")
      const left = w.route.length && X(w.route[0]) < X(w.at)
      if (left) {
        g.save()
        g.translate(2 * Math.round(x), 0)
        g.scale(-1, 1)
      }
      person(x, y, w.id, still || !w.route.length ? 0 : Math.floor(p.tick / 5) + w.id)
      if (left) g.restore()
      if (w === chosen) rect(x - 2, y - 19, 5, 2, "#fff0ce")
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
