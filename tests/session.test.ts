import { test } from "node:test"
import assert from "node:assert/strict"
import { Session, stroke, center, gap } from "../lib/session"
import { tile } from "../lib/park"

test("Timed drag, undo, edited restart, exact replay and original reset", () => {
  const s = new Session()
  s.forward(420)
  const g = ++s.group
  for (const i of stroke(tile(10, 9), tile(10, 13))) {
    s.paint(i, g)
    s.forward(3)
  }
  assert.equal(s.park.map[center], "fence")
  s.undo()
  assert.deepEqual(s.park, s.reference)
  s.barrier()
  s.forward(120)
  s.paint(gap, ++s.group)
  s.forward(3000)
  const expected = s.park
  assert.equal(expected.finished, 100)
  s.repeat()
  for (let i = 0; i < 500; i++) s.forward(8)
  assert.deepEqual(s.park, expected)
  s.restart()
  assert.equal(s.park.map[center], "fence")
  assert.equal(s.park.map[gap], "grass")
  assert.equal(s.park.finished, 0)
  s.scenario("fence")
  assert.equal(s.park.map[center], "grass")
})

test("Editing a replay branches at the current time", () => {
  const s = new Session()
  s.forward(420)
  s.barrier()
  s.repeat()
  s.forward(20)
  s.brush = "fence"
  s.paint(202, ++s.group)
  s.forward(500)
  assert.equal(s.park.map[center], "grass")
  assert.equal(s.park.map[202], "fence")
})

test("Another hundred trips still include a matching reference crowd", () => {
  const s = new Session()
  s.forward(420)
  s.forward(4000)
  s.edit({ kind: "extend", count: 100 })
  s.forward(4000)
  assert.equal(s.park.finished, 200)
  assert.equal(s.reference.finished, 200)
  s.repeat()
  s.forward(6000)
  assert.deepEqual(s.park, s.reference)
})

test("Moving a gate while walking, undoing it and replaying restores the actual route", () => {
  const s = new Session()
  s.forward(420)
  s.brush = "start"
  s.paint(tile(2, 14), ++s.group, tile(0, 12))
  s.forward(150)
  assert.equal(s.park.map[tile(0, 12)], "grass")
  assert.equal(s.park.map[tile(2, 14)], "start")
  s.undo()
  assert.deepEqual(s.park, s.reference)
})

test("Only a speed choice changes playback across crossings, edits, replays and experiments", () => {
  const s = new Session()
  assert.equal(s.park.tick, 0)
  assert.equal(s.rate, 1)
  s.forward(216)
  assert.ok(s.park.firstCrossing)
  assert.equal(s.rate, 1)
  s.forward(61)
  assert.equal(s.rate, 1)
  s.setRate(2)
  s.barrier()
  assert.equal(s.park.map[center], "fence")
  assert.equal(s.rate, 2)
  s.repeat()
  s.forward(216)
  assert.equal(s.rate, 2)
  for (const name of [
    "trinity",
    "central",
    "plaza",
    "campus",
    "lawn",
    "blank",
    "sidewalk",
    "fence",
  ] as const) {
    const fresh = new Session()
    fresh.scenario(name)
    assert.equal(fresh.rate, 1)
    s.scenario(name)
    assert.equal(s.rate, 2)
  }
  s.width("inner")
  assert.equal(s.rate, 2)
  s.setRate(4)
  s.restart()
  assert.equal(s.rate, 4)
})

test("Replaying the same fence under both knowledge rules changes discovery, not the crowd", () => {
  const s = new Session()
  s.forward(420)
  s.barrier()
  s.forward(130)
  const local = s.park
  assert.ok(local.surprises > 0)
  s.knowledge(true)
  assert.equal(s.park.surprises, 0)
  assert.equal(s.park.started, local.started)
  assert.deepEqual(s.park.map, local.map)
  s.knowledge(false)
  assert.deepEqual(s.park, local)
})

test("Sidewalk comparisons count only the ten added tiles in pristine runs", () => {
  const s = new Session()
  s.width("inner")
  s.forward(3000)
  assert.ok(s.widths.inner! > 0)
  s.width("outer")
  s.forward(3000)
  assert.equal(s.widths.outer, 0)
  assert.ok(s.widths.inner! > 0)
  s.undo()
  assert.equal(s.park.usedExtension, 0)
})

test("Drawing after the last arrival brings the same crowd back. Undo removes the visit and the drawing", () => {
  const s = new Session()
  s.forward(4000)
  const finished = s.park.tick
  s.paint(tile(0, 12), ++s.group)
  assert.equal(s.park.trips, 100)
  s.paint(center, ++s.group)
  assert.equal(s.playing, true)
  s.forward(45)
  assert.ok(s.park.crowd[0].previous.length)
  s.undo()
  assert.equal(s.park.map[center], "grass")
  assert.equal(s.park.tick, finished)
  assert.equal(s.park.trips, 100)
  assert.equal(s.park.done, true)
  s.reduced = true
  s.paint(center, ++s.group)
  assert.equal(s.playing, false)
})

test("Gap results count real passages and reset when the opening changes", () => {
  const s = new Session()
  s.forward(510)
  s.barrier()
  s.forward(150)
  const present = new Map(s.park.crowd.map((w) => [w.id, w.walked.length]))
  const next = s.park.started + 1
  s.paint(gap, ++s.group)
  assert.equal(s.park.openings.get(gap)?.size, 0)
  s.forward(3000)
  const through = s.park.openings.get(gap)!
  assert.ok(through.size > 0)
  for (const [id, walk] of s.park.returners) {
    const at = present.get(id + 1) ?? (id + 1 >= next ? 0 : walk.walked.length)
    assert.equal(through.has(id + 1), walk.walked.slice(at).includes(gap))
  }
  s.edit({ kind: "paint", at: gap, terrain: "fence" })
  assert.ok(!s.park.openings.has(gap))
})

test("A quicker crowd still sees the next visit when switching knowledge modes after a long closure", () => {
  const s = new Session()
  s.knowledge(true)
  s.forward(300)
  const g = ++s.group
  for (let y = 0; y < 20; y++) s.paint(tile(10, y), g)
  s.forward(2800)
  s.brush = "grass"
  s.paint(gap, ++s.group)
  s.forward(4000)
  assert.equal(s.park.finished, 100)
  s.paint(center, ++s.group)
  s.forward(500)
  s.knowledge(false)
  assert.ok(s.park.started > 100)
  assert.equal(s.pending, false)
  s.forward(4000)
  assert.equal(s.park.finished, 200)
  assert.equal(s.reference.finished, 200)
})
