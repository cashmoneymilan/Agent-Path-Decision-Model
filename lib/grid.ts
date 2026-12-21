// Cache topology per resolution. No shared active size, so a replay and its
// comparison can run together even when switching between parks.
export const SIZE = 20
export const LARGE = 32
export const tile = (x: number, y: number, n = SIZE) => x + y * n
export const col = (i: number, n = SIZE) => i % n
export const row = (i: number, n = SIZE) => Math.floor(i / n)
export const distance = (a: number, b: number, n = SIZE) =>
  Math.hypot(col(a, n) - col(b, n), row(a, n) - row(b, n))

export function stroke(from: number, to: number, size = SIZE) {
  const dx = col(to, size) - col(from, size),
    dy = row(to, size) - row(from, size)
  const n = Math.max(Math.abs(dx), Math.abs(dy))
  if (!n) return [to]
  return Array.from({ length: n }, (_, i) =>
    tile(
      Math.round(col(from, size) + (dx * (i + 1)) / n),
      Math.round(row(from, size) + (dy * (i + 1)) / n),
      size,
    ),
  )
}

function topology(n: number) {
  const cells = Array.from({ length: n * n }, (_, i) => i)
  const edges = cells.map((i) => {
    const list: { to: number; sideA: number; sideB: number; d: number }[] = []
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++) {
        const x = col(i, n) + dx,
          y = row(i, n) + dy
        if ((!dx && !dy) || x < 0 || y < 0 || x >= n || y >= n) continue
        const to = tile(x, y, n)
        list.push({
          to,
          sideA: dx && dy ? tile(x, row(i, n), n) : to,
          sideB: dx && dy ? tile(col(i, n), y, n) : to,
          d: Math.hypot(dx, dy),
        })
      }
    return list
  })
  const radius = 6
  const windows = cells.map((i) => {
    const nearby: { at: number; d: number; ray: number[] }[] = []
    for (let y = Math.max(0, row(i, n) - radius); y <= Math.min(n - 1, row(i, n) + radius); y++) {
      for (let x = Math.max(0, col(i, n) - radius); x <= Math.min(n - 1, col(i, n) + radius); x++) {
        const at = tile(x, y, n),
          d = distance(i, at, n)
        if (d <= radius) nearby.push({ at, d, ray: stroke(i, at, n).slice(0, -1) })
      }
    }
    return nearby
  })
  return { cells, edges, windows }
}
const cache = new Map<number, ReturnType<typeof topology>>()
export function grid(n: number) {
  let g = cache.get(n)
  if (!g) {
    g = topology(n)
    cache.set(n, g)
  }
  return g
}
