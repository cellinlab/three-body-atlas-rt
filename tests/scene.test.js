import { test } from 'node:test'
import assert from 'node:assert/strict'
import { R, floor, tau, spin, length, rng } from '../src/kit.js'
import { director, chapter, shots, duration } from '../src/director.js'

test('one revolution closes the 8 km diameter habitat and gravity points radially', () => {
  assert.equal(R * 2 * 10, 8000)
  assert.equal(length * 10, 45000)
  assert.ok(Math.abs(spin * spin * R * 10 - 9.81) < 1e-9)
  for (let s = -1200; s <= 1200; s += 30) {
    assert.ok(floor(s, 0, 0).distanceTo(floor(s + tau * R, 0, 0)) < 1e-9)
    assert.ok(Math.abs(floor(s, 10, 0).length() - 390) < 1e-8)
  }
})
test('deterministic lots and six exact shot cuts', () => {
  const a = rng(5),
    b = rng(5)
  for (let i = 0; i < 500; i++) assert.equal(a(), b())
  assert.equal(shots.length, 6)
  shots.forEach(([start], i) => {
    assert.equal(chapter(start), i)
    if (i) assert.equal(chapter(start - 0.001), i - 1)
  })
})
test('camera and deck clearance throughout the film, including the last frame', () => {
  for (let frame = 0; frame <= duration * 24; frame++) {
    const d = director(frame / 24)
    assert.ok(d.eye.distanceTo(d.aim) > 1)
    assert.ok(d.fov > 35 && d.fov < 100)
    assert.ok(d.night >= 0 && d.night <= 1)
    if (!d.exterior) {
      assert.ok(Math.hypot(d.eye.x, d.eye.y) < R)
      assert.ok(Math.abs(d.eye.z) < length / 2)
    } else assert.ok(d.eye.z > length / 2)
  }
})
