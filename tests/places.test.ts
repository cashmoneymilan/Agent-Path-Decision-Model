import { test } from "node:test"
import assert from "node:assert/strict"
import { Park, setup, advance, tile, indices, passable, gates } from "../lib/park"
import { pavedRuns } from "../lib/paving"
import { grid } from "../lib/grid"
import { Session, stroke } from "../lib/session"
import { compareRoutes, referenceFor } from "../lib/comparison"
import { position } from "../lib/paint"

function returnVisit(signCount: number, social = 80) {
  const p = new Park(setup("fence"))
  advance(p, 3500)
  const base = p.enteredGrass
  p.change({ kind: "extend", count: 100 })
  if (social !== 80) p.change({ kind: "tune", settings: { social } })
  for (let x = 3; x <= 15; x++) p.change({ kind: "paint", at: tile(x, 10), terrain: "path" })
  for (const at of [tile(5, 12), tile(7, 12), tile(10, 12), tile(13, 12), tile(16, 12), tile(13, 11)].slice(
    0,
    signCount,
  ))
    p.change({ kind: "paint", at, terrain: "sign" })
  let turns = 0
  for (let tick = 0; tick < 3500 && !p.done; tick++) {
    const before = p.crowd.map((w) => ({
      w,
      at: w.at,
      next: w.route[0],
      progress: w.progress,
      follow: w.following,
    }))
    p.step()
    for (const { w, at, next, progress, follow } of before) {
      if (!follow && w.following) turns++
      if (w.at === at && progress > 0) {
        assert.equal(w.route[0], next)
        assert.ok(w.progress >= progress)
      }
    }
  }
  const walks = [...p.returners.values()].map((v) => v.walked)
  assert.equal(p.finished, 200)
  for (const walk of walks) assert.ok(!walk.some((v, i) => i >= 2 && walk[i - 2] === v))
  return { p, walks, turns, grass: p.enteredGrass - base }
}

test("A straight new sidewalk is legible at the junction and additional signs reduce corner cutting", () => {
  const one = returnVisit(1),
    six = returnVisit(6)
  assert.ok(six.grass < one.grass)
  assert.ok(six.walks.filter((w) => w.includes(tile(10, 10))).length > 80)
  assert.ok(six.turns > 0)
  const p = new Park(setup("fence"))
  advance(p, 1)
  p.change({ kind: "paint", at: tile(9, 10), terrain: "fence" })
  for (let x = 15; x >= 3; x--) if (x !== 9) p.change({ kind: "paint", at: tile(x, 10), terrain: "path" })
  const w = p.crowd[0]
  advance(p, 15)
  assert.equal(w.known[tile(8, 10)], "path")
  assert.equal(w.known[tile(9, 10)], "grass")
  assert.equal(w.known[tile(10, 10)], "grass")
})

test("Social copying changes actual footsteps without resetting a step or immediately reversing", () => {
  const social = returnVisit(0),
    solo = returnVisit(0, 0)
  assert.notEqual(social.p.totalDistance, solo.p.totalDistance)
  assert.notDeepEqual(social.walks, solo.walks)
  assert.ok(social.turns > 0)
  assert.equal(solo.turns, 0)
})

test("An obstacle placed mid-stride causes a smooth retreat and never a step through a closed cell", () => {
  const p = new Park(setup("fence"))
  advance(p, 5)
  const w = p.crowd[0],
    target = w.route[0],
    before = position(w)
  assert.ok(w.progress > 0)
  p.change({ kind: "paint", at: target, terrain: "fence" })
  assert.deepEqual(position(w), before)
  p.step()
  assert.ok(Math.abs(position(w).x - before.x) < 4)
  advance(p, 3000)
  assert.ok(!w.walked.includes(target))
  assert.equal(p.finished, 100)
})

test("All preset sidewalks and gates connect without a single step on grass or through a blocked corner", () => {
  for (const name of ["trinity", "central", "campus", "plaza", "fence", "sidewalk", "lawn"] as const) {
    const p = new Park(setup(name))
    const { map } = p
    const pavement = (i: number) => map[i] === "path" || gates(map[i])
    const size = Math.sqrt(map.length)
    const { edges } = grid(size)
    // Follow the actual strokes rendered on the canvas. Adjacent sidewalks can
    // be separate streets, and a successful park walk could have crossed grass.
    const connections = map.map(() => new Set<number>())
    for (const run of pavedRuns(p)) {
      for (let i = 1; i < run.length; i++) {
        const a = run[i - 1],
          b = run[i]
        const step = edges[a].find((edge) => edge.to === b)
        assert.ok(step && passable(map[step.sideA]) && passable(map[step.sideB]))
        assert.ok(pavement(a) && pavement(b))
        connections[a].add(b)
        connections[b].add(a)
      }
    }
    const reached = new Set([map.indexOf("start")])
    for (const at of reached) for (const to of connections[at]) reached.add(to)
    assert.deepEqual(
      map.flatMap((_, i) => (pavement(i) && !reached.has(i) ? [[i % size, Math.floor(i / size)]] : [])),
      [],
      name,
    )
    // A loop can be broken on one side even when its endpoints remain reachable.
    for (const at of reached) {
      for (const { to, sideA, sideB, d } of edges[at]) {
        if (d === 1 || !pavement(to) || pavement(sideA) || pavement(sideB)) continue
        assert.ok(passable(map[sideA]) && passable(map[sideB]), name + " corner " + at + " to " + to)
      }
    }
  }
})

test("Drawing a barrier splits the painted walk and undo restores the bend beside the rink", () => {
  const s = new Session()
  s.scenario("trinity")
  const runs = pavedRuns(s.park)
  const corner = tile(7, 7, 32)
  assert.ok(runs.some((run) => run.includes(corner)))
  s.brush = "fence"
  s.paint(corner, ++s.group)
  assert.ok(!pavedRuns(s.park).flat().includes(corner))
  s.undo()
  assert.deepEqual(pavedRuns(s.park), runs)
  s.brush = "path"
  const extra = tile(7, 8, 32)
  s.paint(extra, ++s.group)
  assert.ok(pavedRuns(s.park).some((run) => run.includes(extra) && run.includes(corner)))
})

test("All four larger districts use the full grid, support editing, and finish with accessible gates", () => {
  const s = new Session()
  for (const name of ["trinity", "central", "campus", "plaza"] as const) {
    s.scenario(name)
    const p = s.park
    assert.equal(p.size, 32)
    assert.ok(indices(p.map, "start").length >= 2)
    assert.ok(indices(p.map, "goal").length >= 2)
    s.forward(4000)
    assert.equal(p.finished, 100)
    assert.ok([...p.returners.values()].every((v) => v.walked.every((i) => passable(p.map[i]))))
    const group = ++s.group
    s.brush = "fence"
    const trail = stroke(tile(25, 27, 32), tile(29, 27, 32), 32)
    for (const at of trail) s.paint(at, group)
    assert.ok(trail.every((at) => p.map[at] === "fence"))
    s.undo()
    assert.deepEqual(s.park, s.reference)
  }
})

test("Closing a bridge or station approach changes routes and reopening replays exactly", () => {
  for (const name of ["central", "plaza"] as const) {
    const s = new Session()
    s.scenario(name)
    s.forward(560)
    const visits = s.crossing.map((i) => s.park.visits[i])
    s.toggleCrossing()
    assert.equal(s.crossingState, "closed")
    s.forward(650)
    assert.deepEqual(
      s.crossing.map((i) => s.park.visits[i]),
      visits,
    )
    assert.ok(s.park.surprises > 0)
    s.toggleCrossing()
    s.forward(3000)
    assert.equal(s.park.finished, 100)
    assert.ok(s.crossing.some((i, k) => s.park.visits[i] > visits[k]))
    assert.notEqual(s.park.totalDistance, s.reference.totalDistance)
    const expected = s.park
    s.repeat()
    s.forward(4000)
    assert.deepEqual(s.park, expected)
  }
})

test("The Toronto comparison reads actual grass steps, stays independent of planning, and survives wear decay", () => {
  const s = new Session()
  s.scenario("trinity")
  assert.ok(compareRoutes(s.park).every((r) => !r.matched))
  s.forward(340)
  s.compare = true
  s.forward(3000)
  const results = compareRoutes(s.park)
  assert.ok(results[0].matched > 0)
  assert.ok(results[1].matched < results[1].samples)
  assert.deepEqual(s.park, s.reference)
  s.park.wear.fill(0)
  assert.deepEqual(compareRoutes(s.park), results)
  s.scenario("central")
  assert.equal(s.compare, false)
  s.forward(3500)
  assert.ok(compareRoutes(s.park).every((r) => r.matched > 0))
  s.scenario("campus")
  assert.equal(referenceFor(s.name), null)
  assert.deepEqual(compareRoutes(s.park), [])
})

test("A route comparison can miss a surveyed line when the entrances are changed", () => {
  const c = setup("trinity")
  c.map = c.map.map((t) => (t === "start" || t === "goal" ? "grass" : t))
  c.map[tile(0, 21, 32)] = "start"
  c.map[tile(1, 21, 32)] = "goal"
  const p = new Park(c)
  advance(p, 3300)
  assert.equal(p.finished, 100)
  assert.equal(compareRoutes(p)[0].matched, 0)
  assert.ok(p.visits[tile(1, 21, 32)] === 100)
})
