import { test } from "node:test"
import assert from "node:assert/strict"
import { Session, stroke, center, gap } from "../lib/session"
import { tile } from "../lib/park"

test("Timed drag, undo, edited restart, exact replay and original reset", () => {
  const s = new Session()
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
  s.brush = "start"
  s.paint(tile(2, 14), ++s.group, tile(0, 12))
  s.forward(150)
  assert.equal(s.park.map[tile(0, 12)], "grass")
  assert.equal(s.park.map[tile(2, 14)], "start")
  s.undo()
  assert.deepEqual(s.park, s.reference)
})
