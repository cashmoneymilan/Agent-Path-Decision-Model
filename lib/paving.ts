import { cityWalks } from "./atlas"
import { grid } from "./grid"
import { gates, passable, type Park } from "./park"

// Keep a curved avenue and a neighbouring side street separate between
// their junctions. Rebuild only from surviving steps after an edit.
export function pavedRuns({ name, map, size }: Park) {
  const { edges } = grid(size)
  const paved = (i: number) => map[i] === "path" || gates(map[i])
  const original = new Set<number>()
  const runs: number[][] = []
  if (name === "trinity" || name === "central") {
    for (const path of cityWalks(name)) {
      let run: number[] = []
      for (const i of path) {
        original.add(i)
        if (!paved(i)) {
          run = []
          continue
        }
        const last = run.at(-1)
        if (last !== undefined) {
          const step = edges[last].find((edge) => edge.to === i)
          if (!step || !passable(map[step.sideA]) || !passable(map[step.sideB])) run = []
        }
        if (!run.length) runs.push(run)
        run.push(i)
      }
    }
  }
  // New pavement and the other presets use the editable tile connections.
  map.forEach((_, i) => {
    if (!paved(i) || original.has(i)) return
    runs.push([i])
    for (const { to, sideA, sideB, d } of edges[i]) {
      if (to < i && !original.has(to)) continue
      if (!paved(to) || !passable(map[sideA]) || !passable(map[sideB])) continue
      if (d > 1 && (paved(sideA) || paved(sideB))) continue
      runs.push([i, to])
    }
  })
  return runs
}
