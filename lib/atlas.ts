import { LARGE as N, tile, stroke } from "./grid"
import type { Terrain } from "./park"
export type District = "trinity" | "central" | "campus" | "plaza"
type Point = [number, number]
const at = ([x, y]: Point) => tile(x, y, N)
export function line(...points: Point[]) {
  const list = [at(points[0])]
  for (const p of points.slice(1)) list.push(...stroke(list[list.length - 1], at(p), N))
  return list
}
export const bridge = line([20, 14], [21, 14])
export const concourse = line([9, 16], [12, 16])
// Each map is built from its formal paths. No study traces enter the model.
export function district(name: District) {
  const m = Array<Terrain>(N * N).fill("grass")
  function dot(t: Terrain, x: number, y: number) {
    if (x >= 0 && y >= 0 && x < N && y < N) m[tile(x, y, N)] = t
  }
  function path(...points: Point[]) {
    for (const i of line(...points)) m[i] = "path"
  }
  function box(t: Terrain, x: number, y: number, w: number, h: number) {
    for (let a = x; a < x + w; a++) for (let b = y; b < y + h; b++) dot(t, a, b)
  }
  function oval(t: Terrain, x: number, y: number, w: number, h: number) {
    for (let a = x - w; a <= x + w; a++)
      for (let b = y - h; b <= y + h; b++) if (((x - a) / w) ** 2 + ((y - b) / h) ** 2 <= 1) dot(t, a, b)
  }
  function grove(...points: Point[]) {
    for (const [x, y] of points) dot("tree", x, y)
  }
  function entrances(starts: Point[], goals: Point[]) {
    for (const [x, y] of starts) dot("start", x, y)
    for (const [x, y] of goals) dot("goal", x, y)
  }
  // Landscape orientation follows Toronto's 2026 report, p.18. East is up.
  if (name === "trinity") {
    box("tree", 0, 0, 32, 2)
    box("tree", 0, 2, 5, 5)
    box("tree", 0, 7, 3, 14)
    box("tree", 0, 30, 32, 2)
    box("tree", 29, 24, 3, 6)
    grove(
      [3, 10],
      [4, 7],
      [4, 8],
      [7, 8],
      [8, 8],
      [12, 7],
      [15, 4],
      [18, 3],
      [19, 8],
      [23, 6],
      [28, 8],
      [30, 12],
      [29, 19],
      [30, 22],
      [28, 22],
      [18, 20],
      [20, 19],
      [22, 18],
      [7, 18],
      [6, 19],
      [8, 20],
      [8, 24],
      [10, 25],
      [18, 24],
      [14, 23],
      [22, 26],
      [25, 27],
      [26, 26],
      [20, 28],
      [4, 28],
      [5, 23],
      [2, 23],
    )
    box("rink", 8, 4, 3, 3)
    box("court", 24, 4, 4, 6)
    box("hall", 10, 26, 7, 4)
    box("hall", 23, 24, 4, 4)
    path([1, 29], [2, 25], [4, 21], [6, 19], [10, 10], [12, 9], [14, 10], [17, 13], [18, 16], [18, 29])
    path([0, 21], [4, 21], [8, 19], [11, 16], [14, 18], [17, 20])
    path([4, 21], [6, 24], [8, 25], [10, 21], [12, 20], [22, 20], [26, 21], [27, 22], [27, 28], [28, 29])
    path([7, 29], [8, 26], [10, 21])
    path([5, 2], [7, 6], [8, 7], [11, 7], [14, 10])
    path([11, 2], [12, 5], [11, 7])
    path([12, 5], [14, 10])
    path([20, 20], [20, 24], [18, 24])
    path([20, 24], [22, 26], [22, 28])
    path([18, 29], [22, 20], [27, 11], [30, 3])
    path(
      [24, 10],
      [26, 11],
      [27, 14],
      [27, 17],
      [26, 19],
      [24, 20],
      [22, 19],
      [21, 16],
      [21, 14],
      [22, 11],
      [24, 10],
    )
    path([27, 15], [31, 15], [26, 19])
    path([27, 14], [29, 9], [30, 3], [29, 2], [29, 6])
    path([26, 21], [26, 19])
    path([27, 28], [25, 29])
    entrances(
      [
        [5, 2],
        [11, 2],
        [0, 21],
        [18, 29],
      ],
      [
        [30, 3],
        [31, 15],
        [28, 29],
      ],
    )
  } else if (name === "central") {
    // Central Park South, from the lower loop to the Pond and Gapstow Bridge.
    box("tree", 0, 0, 32, 2)
    box("tree", 0, 1, 2, 30)
    box("tree", 0, 30, 32, 2)
    oval("tree", 13, 19, 5, 6)
    oval("tree", 17, 21, 3, 4)
    box("tree", 24, 3, 7, 6)
    box("hall", 26, 4, 3, 3)
    oval("water", 21, 20, 3, 7)
    oval("water", 17, 25, 6, 2)
    oval("water", 22, 25, 2, 3)
    oval("water", 19, 12, 2, 2)
    box("water", 20, 12, 2, 6)
    box("rink", 12, 6, 5, 4)
    grove(
      [2, 5],
      [3, 6],
      [4, 9],
      [3, 10],
      [4, 16],
      [3, 18],
      [5, 23],
      [4, 25],
      [5, 27],
      [8, 18],
      [8, 14],
      [9, 9],
      [10, 6],
      [13, 4],
      [17, 4],
      [18, 4],
      [21, 7],
      [20, 6],
      [23, 10],
      [26, 15],
      [28, 16],
      [27, 20],
      [28, 23],
      [26, 25],
      [30, 26],
      [15, 28],
      [10, 28],
      [9, 27],
      [9, 25],
    )
    path(
      [2, 28],
      [5, 26],
      [6, 23],
      [6, 16],
      [5, 10],
      [6, 6],
      [9, 3],
      [15, 2],
      [18, 5],
      [19, 8],
      [22, 11],
      [27, 13],
      [29, 18],
      [29, 27],
      [31, 29],
    )
    path([6, 16], [9, 12], [11, 12], [13, 14], [22, 14], [24, 18], [26, 19], [29, 18])
    path([9, 3], [11, 6], [11, 10], [9, 12])
    path([11, 10], [14, 11], [17, 10], [19, 8])
    path([6, 22], [8, 22], [9, 24], [11, 27], [14, 29], [21, 29], [24, 28], [26, 23], [26, 19])
    path([8, 22], [8, 17], [9, 12])
    path([22, 14], [22, 11])
    path([24, 28], [27, 28], [29, 27], [31, 21])
    path([6, 23], [8, 27], [11, 30])
    path([13, 14], [13, 16], [14, 18], [15, 21], [13, 23], [11, 22], [11, 19], [13, 16])
    path([31, 14], [28, 14], [25, 15], [22, 14])
    path([6, 16], [8, 15], [12, 14], [13, 14])
    entrances(
      [
        [2, 28],
        [11, 30],
        [31, 29],
        [31, 14],
      ],
      [
        [9, 3],
        [17, 10],
        [8, 15],
        [31, 21],
      ],
    )
  } else if (name === "campus") {
    box("tree", 0, 0, 32, 2)
    box("tree", 0, 30, 32, 2)
    for (const x of [1, 12, 24]) {
      box("hall", x, 3, 7, 4)
      box("hall", x, 26, 7, 4)
    }
    box("hall", 1, 14, 4, 5)
    box("hall", 27, 14, 4, 5)
    grove(
      [2, 8],
      [7, 8],
      [11, 4],
      [20, 5],
      [22, 4],
      [25, 8],
      [30, 9],
      [8, 13],
      [9, 13],
      [7, 17],
      [8, 19],
      [11, 18],
      [21, 12],
      [23, 13],
      [20, 18],
      [21, 18],
      [22, 19],
      [26, 23],
      [24, 25],
      [23, 28],
      [20, 27],
      [10, 26],
      [9, 28],
      [4, 23],
      [2, 24],
    )
    for (const y of [9, 23]) path([0, y], [31, y])
    for (const x of [5, 15, 26]) {
      path([x, 7], [x, 9])
      path([x, 23], [x, 25])
    }
    for (const x of [6, 25]) path([x, 9], [x, 23])
    path([6, 16], [11, 16], [14, 13], [17, 13], [20, 16], [25, 16])
    path([11, 16], [14, 19], [17, 19], [20, 16])
    oval("water", 16, 16, 1, 1)
    entrances(
      [
        [0, 9],
        [0, 23],
      ],
      [
        [31, 9],
        [31, 23],
      ],
    )
  } else {
    // A station forecourt with a fountain, two platforms and a public square.
    box("tree", 0, 0, 32, 2)
    box("tree", 0, 30, 32, 2)
    for (const x of [1, 11, 24]) {
      box("hall", x, 2, x === 11 ? 10 : 7, 5)
      box("hall", x, 26, x === 11 ? 10 : 7, 4)
    }
    box("station", 0, 13, 4, 7)
    box("station", 28, 13, 4, 7)
    for (const y of [9, 23]) path([1, y], [30, y])
    for (const x of [6, 25]) path([x, 7], [x, 25])
    for (const x of [3, 28]) {
      path([x, 7], [x, 9])
      path([x, 23], [x, 25])
    }
    path([15, 7], [15, 12], [12, 15], [12, 17], [15, 20], [15, 25])
    path([16, 7], [16, 12], [19, 15], [19, 17], [16, 20], [16, 25])
    path([4, 16], [12, 16])
    path([19, 16], [27, 16])
    path([6, 9], [12, 15])
    path([19, 17], [25, 23])
    box("water", 14, 14, 4, 5)
    for (const x of [5, 9, 22, 26]) for (const y of [11, 14, 18, 21]) grove([x, y])
    grove(
      [1, 12],
      [2, 11],
      [1, 22],
      [11, 20],
      [12, 21],
      [20, 11],
      [20, 13],
      [28, 12],
      [30, 11],
      [28, 21],
      [29, 22],
      [10, 24],
      [22, 25],
    )
    entrances(
      [
        [4, 16],
        [3, 25],
        [15, 7],
      ],
      [
        [28, 7],
        [27, 16],
        [16, 25],
      ],
    )
  }
  return m
}
