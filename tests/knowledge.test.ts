import { test } from "node:test"
import assert from "node:assert/strict"
import { Park, setup, advance, tile, col, fieldOfView, strip, passable } from "../lib/park"
import { center, gap } from "../lib/session"

test("The tenth walker is first to step onto grass. More time pressure changes who goes first", () => {
  const p = new Park(setup("fence"))
  advance(p, 210)
  assert.equal(p.firstCrossing, 0)
  advance(p, 30)
  assert.equal(p.firstCrossing, 10)
  assert.equal(p.firstTick, 216)
  advance(p, 3000)
  assert.equal(p.finished, 100)
  assert.ok(p.crossings > 50)
  const c = setup("fence")
  c.settings.pressure = 100
  const fast = new Park(c)
  advance(fast, 300)
  assert.notEqual(fast.firstCrossing, 10)
})

test("The front walker discovers the fence before the one down the trail, hesitates, remembers and adapts", () => {
  const p = new Park(setup("fence"))
  advance(p, 420)
  const near = p.crowd.find((w) => w.at === tile(9, 12))!
  const far = p.crowd.find((w) => w.at === tile(4, 12))!
  assert.ok(far.route.includes(center))
  p.change({ kind: "paint", at: center, terrain: "fence" })
  assert.equal(near.known[center], "fence")
  assert.ok(near.pause > 0)
  assert.equal(far.known[center], "grass")
  assert.ok(far.route.includes(center))
  const stop = near.at
  advance(p, 8)
  assert.equal(near.at, stop)
  assert.ok(near.pause > 0)
  advance(p, 100)
  assert.equal(far.known[center], "fence")
  assert.ok(!far.walked.includes(center))
  advance(p, 3000)
  assert.equal(p.finished, 100)
  assert.equal(p.wear[center], 0)
  assert.equal(near.known[center], "fence")
  assert.ok(!near.sees.includes(center))
})

test("A hidden opening rescues both early and late arrivals after a complete closure", () => {
  const p = new Park(setup("fence"))
  advance(p, 420)
  const priorSteps = new Map([...p.returners].map(([id, r]) => [id, r.walked.length]))
  for (const w of p.crowd) priorSteps.set(w.id - 1, w.walked.length)
  for (let i = 0; i < 20; i++) p.change({ kind: "paint", at: tile(10, i), terrain: "fence" })
  advance(p, 450)
  assert.ok(p.waiting > 0)
  p.change({ kind: "paint", at: gap, terrain: "grass" })
  advance(p, 4000)
  assert.equal(p.finished, 100)
  for (const [id, { walked }] of p.returners) {
    assert.ok(walked.slice(priorSteps.get(id) ?? 0).every((i) => col(i) !== 10 || i === gap))
  }
})

test("Trees and fences hide distant tiles. Diagonal steps cannot sneak between barriers", () => {
  const c = setup("blank")
  c.map[1] = "water"
  c.map[20] = "tree"
  c.map[21] = "start"
  c.map[63] = "goal"
  c.map[22] = "tree"
  c.map[41] = "fence"
  assert.ok(!fieldOfView(c.map, 21, 3).includes(23))
  assert.ok(!fieldOfView(c.map, 21, 3).includes(61))
  const p = new Park(c)
  advance(p, 90)
  assert.equal(p.started, p.waiting)
  assert.equal(p.worn, 0)
  p.change({ kind: "paint", at: 41, terrain: "grass" })
  advance(p, 3000)
  assert.equal(p.finished, 100)
  assert.ok([...p.returners.values()].every(({ walked }) => walked.every((i) => passable(p.map[i]))))
})

test("Word of mouth reduces surprise when walkers share a single opening", () => {
  function run(social: number) {
    const c = setup("fence")
    c.settings.social = social
    const p = new Park(c)
    advance(p, 420)
    for (let y = 9; y <= 14; y++) p.change({ kind: "paint", at: tile(10, y), terrain: "fence" })
    advance(p, 180)
    p.change({ kind: "paint", at: gap, terrain: "grass" })
    advance(p, 3000)
    assert.equal(p.finished, 100)
    return p
  }
  const social = run(80),
    solo = run(0)
  assert.ok(social.followers > 0)
  assert.equal(solo.followers, 0)
  assert.ok(social.surprises < solo.surprises)
  assert.ok(social.openings.get(gap)!.size > 0)
})

test("Same people return with their earlier walk in memory", () => {
  const p = new Park(setup("fence"))
  advance(p, 3000)
  const first = p.returners.get(0)!
  p.change({ kind: "extend", count: 100 })
  advance(p, 1)
  assert.deepEqual(p.crowd[0].previous, first.walked)
  assert.equal(p.crowd[0].id, 101)
  assert.notEqual(p.crowd[0].known, first.known)
})

test("Widening the sidewalk on opposite sides changes actual usage", () => {
  function run(side: "inner" | "outer") {
    const p = new Park(setup("fence"))
    for (const at of strip(side)) p.change({ kind: "paint", at, terrain: "path" })
    advance(p, 3000)
    const visited = [...p.returners.values()].filter((r) => r.walked.some((i) => strip(side).includes(i)))
    assert.equal(p.usedExtension, visited.length)
    return p.usedExtension
  }
  assert.ok(run("inner") > run("outer"))
})
