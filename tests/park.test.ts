import { test } from "node:test"
import assert from "node:assert/strict"
import { Park, advance, col, row, tile, setup, signSite, type Event, type Terrain, gates } from "../lib/park"

function paint(p: Park, x: number, y: number, terrain: Terrain) {
  return p.change({ kind: "paint", at: tile(x, y), terrain })
}

test("Pinewood with instant knowledge: cut through a trail, close the last exit and reopen a gap", () => {
  const config = setup("fence")
  config.settings.sight = 0
  const p = new Park(config)
  advance(p, 540)
  const walker = p.crowd.find((w) => row(w.at) === 12 && col(w.at) < 10 && w.route.includes(tile(10, 12)))!
  assert.ok(walker)
  const done = p.finished
  assert.ok(p.wear[tile(10, 12)] > 0.5)
  for (let y = 10; y <= 13; y++) paint(p, 10, y, "fence")
  assert.ok(walker.route.length)
  assert.ok(!walker.route.includes(tile(10, 12)))
  for (let y = 0; y < 20; y++) paint(p, 10, y, "fence")
  const ahead = p.crowd.find((w) => col(w.at) > 10)!
  const was = ahead.at,
    stop = walker.at
  advance(p, 45)
  assert.equal(walker.at, stop)
  assert.notEqual(ahead.at, was)
  assert.ok(p.waiting > 0)
  paint(p, 10, 11, "grass")
  assert.ok(walker.route.includes(tile(10, 11)))
  advance(p, 3000)
  assert.equal(walker.at, walker.goal)
  assert.equal(p.wear[tile(10, 12)], 0)
  assert.equal(p.crowd.length, 0)
  assert.ok(p.finished > done)
  assert.equal(p.started, 100)
  assert.equal(p.finished, 100)
})

test("An occupied tile allows exit only. No corner cutting or ghost steps", () => {
  const c = setup("blank")
  c.trips = 2
  c.settings.interval = 80
  const p = new Park(c)
  paint(p, 0, 0, "start")
  paint(p, 3, 3, "goal")
  advance(p, 2)
  const w = p.crowd[0]
  assert.equal(w.route[0], tile(1, 1))
  paint(p, 1, 0, "water")
  paint(p, 0, 1, "tree")
  advance(p, 60)
  assert.equal(p.waiting, 1)
  assert.equal(p.worn, 0)
  paint(p, 0, 1, "grass")
  advance(p, 12)
  assert.equal(w.at, tile(0, 1))
  paint(p, 0, 1, "fence")
  advance(p, 120)
  assert.equal(p.finished, 1)
  assert.equal(p.waiting, 1)
  assert.equal(p.wear[tile(0, 1)], 0)
  paint(p, 1, 0, "grass")
  advance(p, 120)
  assert.equal(p.finished, 2)
})

test("Blank canvas, gate protection, reassignment and restart after losing all goals", () => {
  const p = new Park(setup("blank"))
  advance(p, 100)
  assert.equal(p.started, 0)
  paint(p, 0, 0, "start")
  assert.equal(paint(p, 0, 0, "tree"), false)
  paint(p, 10, 10, "goal")
  paint(p, 11, 11, "goal")
  advance(p, 15)
  paint(p, 10, 10, "grass")
  assert.equal(p.crowd[0].goal, tile(11, 11))
  paint(p, 11, 11, "grass")
  assert.equal(p.waiting, 1)
  paint(p, 18, 18, "goal")
  assert.equal(p.crowd[0].goal, tile(18, 18))
  p.change({ kind: "paint", from: 0, at: 20, terrain: "start" })
  assert.equal(p.map[0], "grass")
  assert.equal(p.map[20], "start")
  advance(p, 3000)
  assert.equal(p.finished, 100)
})

test("Wear attracts later walkers, then recovers. Signs influence but do not force decisions", () => {
  const run = (timing: "early" | "late" | "never", habit = 75) => {
    const c = setup("lawn", timing)
    c.settings.habit = habit
    const p = new Park(c)
    advance(p, 1050)
    if (timing === "late") assert.equal(p.map[signSite], "grass")
    advance(p, 2000)
    assert.equal(p.finished, 100)
    return p.crossings
  }
  const early = run("early"),
    late = run("late"),
    none = run("never")
  assert.ok(early > 0 && early < late && late < none)
  assert.ok(none > run("never", 0))
  const p = new Park(setup("fence"))
  advance(p, 550)
  const before = p.wear[tile(9, 12)]
  for (let y = 0; y < 20; y++) paint(p, 4, y, "fence")
  advance(p, 1600)
  assert.ok(before > 0.5)
  assert.equal(p.wear[tile(9, 12)], 0)
})

test("Replay at different playback speeds includes the same timed edits and arrivals", () => {
  const c = setup("campus")
  assert.equal(c.map.filter(gates).length, 4)
  const events: Event[] = [
    { group: 0, tick: 0, change: { kind: "paint", terrain: "path", at: tile(5, 5, 32) } },
    { group: 1, tick: 270, change: { kind: "paint", terrain: "tree", at: tile(4, 5, 32) } },
    { group: 2, tick: 432, change: { kind: "tune", settings: { pressure: 92, interval: 14 } } },
  ]
  const normal = new Park(c),
    fast = new Park(c)
  let a = 0,
    b = 0
  for (let i = 0; i < 3200; i++) a = advance(normal, 1, events, a)
  for (let i = 0; i < 400; i++) b = advance(fast, 8, events, b)
  assert.equal(normal.finished, 100)
  assert.equal(a, events.length)
  assert.deepEqual(normal, fast)
})

test("Campus includes a lawn crossing that can be paved and compared", () => {
  const c = setup("campus")
  const original = new Park(c)
  advance(original, 3000)
  assert.ok(original.worn > 10)
  assert.ok(original.crossings > 0 && original.crossings < 100)
  original.wear.forEach((n, i) => {
    if (n > 0.15) c.map[i] = "path"
  })
  const paved = new Park(c)
  advance(paved, 3000)
  assert.equal(paved.finished, 100)
  assert.ok(paved.crossings < original.crossings)
})
