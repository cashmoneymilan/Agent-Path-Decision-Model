import type { Park } from "./park"
import { col, row } from "./grid"
type Draw = (x: number, y: number, w: number, h: number, color: string) => void

// Work with rectangular runs of the remaining footprint, so a brush can
// demolish part of a building without leaving an invisible obstacle.
export function landmarks(p: Park, rect: Draw, oval: Draw) {
  const { map, size: n } = p
  const seen = new Set<number>()
  map.forEach((t, i) => {
    if (seen.has(i) || !(t === "hall" || t === "court" || t === "rink" || t === "station")) return
    let a = 1,
      b = 1
    while (col(i, n) + a < n && map[i + a] === t && !seen.has(i + a)) a++
    while (
      row(i, n) + b < n &&
      Array.from({ length: a }, (_, j) => i + n * b + j).every((k) => map[k] === t && !seen.has(k))
    )
      b++
    for (let u = 0; u < a; u++) for (let v = 0; v < b; v++) seen.add(i + u + v * n)
    const x = 18 * col(i, n),
      y = 10 * row(i, n),
      w = 18 * a,
      h = 10 * b,
      m = Math.round(w / 2)
    rect(x + 2, y + 2, w, h, "#385f33")
    rect(x, y, w, h, "#263346")
    if (h <= 10 || w <= 18) {
      rect(x + 1, y + 1, w - 2, h - 2, "#999580")
      return
    }
    if (t === "court" || t === "rink") {
      const rink = t === "rink"
      rect(x + 1, y + 1, w - 2, h - 3, rink ? "#fff0ce" : "#377551")
      rect(x + 3, y + 3, w - 6, h - 7, rink ? "#91bdeb" : "#398694")
      const panes = rink || a < 3 ? 1 : 2
      for (let j = 0; j < panes; j++) {
        const left = x + Math.floor((j * w) / panes) + 5,
          r = Math.floor(w / panes) - 10
        for (const dx of [0, r]) rect(left + dx, y + 5, 1, h - 10, "#f2ebc4")
        for (const dy of [5, h - 6]) rect(left, y + dy, r, 1, "#f2ebc4")
        if (rink) {
          rect(x + m, y + 4, 1, h - 8, "#de6545")
          for (const offset of [0.3, 0.7]) rect(x + w * offset, y + 4, 1, h - 8, "#398694")
          oval(x + m, y + h / 2, 4, 3, "#fff0ce")
          oval(x + m, y + h / 2, 2, 2, "#91bdeb")
        } else {
          rect(left, y + h / 2 - 1, r, 2, "#263346")
          for (const fy of [0.28, 0.72]) rect(left, y + fy * h, r, 1, "#fff0ce")
          rect(left + r / 2, y + h * 0.28, 1, h * 0.44, "#fff0ce")
        }
      }
      return
    }
    if (t === "station") {
      rect(x + 2, y + 2, w - 4, h - 5, "#716852")
      for (let j = 6; j < h - 3; j += 4) rect(x + 5, y + j, w - 10, 2, "#d4cbab")
      for (const u of [3, w - 6]) rect(x + u, y + 2, 3, h - 5, "#263346")
      rect(x + 1, y, w - 2, 16, "#263346")
      rect(x + 3, y + 2, w - 6, 12, "#398694")
      for (let j = 0; j < 5; j++) {
        rect(x + m - 6 + j, y + 4 + j, 2, 2, "#fff0ce")
        rect(x + m + 4 - j, y + 4 + j, 2, 2, "#fff0ce")
      }
      for (const u of [-6, 4]) rect(x + m + u, y + 4, 2, 8, "#fff0ce")
      return
    }
    const urban = p.name === "plaza"
    const height = urban ? 10 : 6
    const top = y - height
    rect(x, top, w, h + height, "#263346")
    rect(x + 1, top + 1, w - 2, h + height - 3, urban ? "#999580" : "#c19658")
    const roof = urban ? h - 10 : h - 6
    for (let v = top + roof; v < y + h - 5; v += 8) {
      for (let u = 5; u <= w - 7; u += 9) {
        rect(x + u, v, 5, 6, "#47382e")
        rect(x + u + 1, v + 1, 3, 3, (u + v) % 4 === 0 ? "#ffe2a0" : "#91bdeb")
      }
    }
    rect(x + m - 5, y + h - 11, 10, 10, "#47382e")
    rect(x + m - 3, y + h - 10, 6, 8, "#263346")
    rect(x + m - 7, y + h - 3, 14, 3, "#d4cbab")
    rect(x, top, w, roof, urban ? "#263346" : "#573e27")
    if (urban) {
      rect(x + 2, top + 2, w - 4, roof - 5, "#716852")
      rect(x + 3, top + 3, w - 6, roof - 7, "#999580")
      for (let j = 7; j < w - 13; j += 19) {
        rect(x + j, top + 6, 10, 8, "#263346")
        rect(x + j, top + 5, 9, 7, "#d4cbab")
        for (let k = 0; k < 3; k++) rect(x + j + 2, top + 6 + k * 2, 5, 1, "#716852")
      }
    } else {
      for (let k = 1; k < roof - 1; k++) {
        const inset = Math.min(k, roof - k, 10)
        rect(
          x + inset,
          top + k,
          w - inset * 2,
          1,
          k === Math.floor(roof / 2)
            ? "#f1b34f"
            : k < roof / 2
              ? k % 3
                ? "#d59750"
                : "#c19658"
              : k % 3
                ? "#996740"
                : "#936844",
        )
        rect(x + 1, top + k, inset, 1, "#996740")
      }
      for (let j = 18; j < w - 14; j += 28) {
        rect(x + j, top + 4, 6, 8, "#573e27")
        rect(x + j - 1, top + 3, 8, 3, "#d4cbab")
      }
    }
  })
}

export function ballField(x: number, y: number, rect: Draw, oval: Draw) {
  oval(x, y, 26, 14, "#739d47")
  for (let j = 0; j <= 21; j++) {
    const half = Math.min(j * 2, Math.round(Math.sqrt(Math.max(0, 1 - ((j - 6) / 16) ** 2)) * 24))
    rect(x - half, y - 10 + j, 2 * half + 1, 1, "#c19658")
  }
  for (let j = 0; j <= 14; j++) {
    const half = 2 * Math.min(j, 14 - j)
    rect(x - half, y - 8 + j, half * 2 + 1, 1, "#759d50")
  }
  for (const [u, v] of [
    [0, -9],
    [-14, -1],
    [14, -1],
    [0, 6],
  ])
    rect(x + u - 1, y + v, 3, 2, "#fff0ce")
  oval(x, y, 3, 2, "#dfb676")
}
