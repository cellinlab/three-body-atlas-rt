import { coachZ } from '../src/director.js'
import { weather, cloudFloor, cloudTop } from '../src/airlight.js'
import { readFileSync } from 'node:fs'
import { boulevard } from '../src/city.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { R, floor, tau, spin, length, rng } from '../src/kit.js'
import { director, chapter, shots, duration } from '../src/director.js'
import { banks, origin, extent } from '../src/cumulus.js'
import { antipode, river, bank, reserve, waterfront, skyline } from '../src/waterfront.js'
import { Batch } from '../src/kit.js'
import { Texture, Group, MeshStandardMaterial, Matrix4, Vector3 } from 'three/webgpu'

test('one revolution closes the 8 km diameter habitat and gravity points radially', () => {
  assert.equal(R * 2 * 10, 8000)
  assert.equal(length * 10, 45000)
  assert.ok(Math.abs(spin * spin * R * 10 - 9.81) < 1e-9)
  for (let s = -1200; s <= 1200; s += 30) {
    assert.ok(floor(s, 0, 0).distanceTo(floor(s + tau * R, 0, 0)) < 1e-9)
    assert.ok(Math.abs(floor(s, 10, 0).length() - 390) < 1e-8)
  }
})
test('deterministic lots and six navigation markers', () => {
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

test('the street camera stays outside the bus, rises past the roofline and looks across the cylinder', () => {
  for (let f = 0; f < 18 * 24; f++) {
    const t = f / 24,
      z = coachZ(t)
    const { eye } = director(t)
    const arc = Math.atan2(eye.x, -eye.y) * R
    const aboveRoad = R - Math.hypot(eye.x, eye.y) - 1
    assert.ok(aboveRoad > 0.08)
    assert.ok(
      Math.abs(z - eye.z) > 0.65 || aboveRoad > 0.38 || Math.abs(arc - boulevard(eye.z) - 2.53) > 0.18,
    )
  }
  const d = director(21.25)
  assert.ok(d.aim.clone().sub(d.eye).normalize().y > 0.9)
})
test('caption cues are separated and end before the picture cuts out', () => {
  const srt = readFileSync(new URL('../docs/narration.zh.srt', import.meta.url), 'utf8')
  const secs = (s) => s.split(':').reduce((n, val) => 60 * n + Number(val.replace(',', '.')), 0)
  let last = 0
  const cues = srt.trim().split(/\r?\n\r?\n/)
  assert.equal(cues.length, 14)
  for (const cue of cues) {
    const [start, end] = cue.split('\n')[1].split(' --> ').map(secs)
    assert.ok(start >= last && start < end && end < duration)
    last = end
  }
})

test('cloud density is a repeatable 3-D field with independent layers', () => {
  const a = weather(32),
    b = weather(32)
  assert.equal(a.isData3DTexture, true)
  assert.equal(a.image.data.length, 32 ** 3 * 4)
  assert.deepEqual(a.image.data, b.image.data)
  assert.notDeepEqual(a.image.data.slice(0, 4096), a.image.data.slice(4096, 8192))
  a.dispose()
  b.dispose()
})
test('a continuous shot flies from the road through the weather deck and into the axial lock', () => {
  assert.ok(director(19).eye.y < cloudFloor)
  assert.ok(director(21).eye.y > cloudFloor && director(21).eye.y < -218)
  assert.ok(director(32).eye.y > cloudTop)
  assert.equal(director(24).exposure, 1)
  assert.ok(director(52.8).eye.z < -2200)
  for (let frame = 1; frame < 53 * 24; frame++) {
    const a = director((frame - 1) / 24),
      b = director(frame / 24)
    assert.ok(a.eye.distanceTo(b.eye) < 13)
    assert.ok(a.aim.sub(a.eye).angleTo(b.aim.sub(b.eye)) < 0.041)
    if (frame < 52 * 24) assert.equal(b.exposure, 1)
  }
  for (const cut of [53, 66]) {
    assert.equal(director(cut).exposure, 0)
    assert.equal(director(cut + 1).exposure, 1)
  }
})

test('dense updraft, open sky and slow glide at the reveal on all quality levels', () => {
  for (const level of [0, 1, 2]) {
    const map = banks(level),
      { width, height, depth, data } = map.image
    const sample = (t) => {
      const [x, y, z] = director(t)
        .eye.toArray()
        .map((p, i) => Math.floor(((p - origin[i]) * [width, height, depth][i]) / extent[i]))
      const o = 4 * ((z * height + y) * width + x)
      return data.slice(o, o + 3)
    }
    for (const t of [22.75, 23, 23.125]) {
      const [density, sunDepth] = sample(t)
      assert.ok(density > 186 && sunDepth > 80)
    }
    for (const t of [24, 25, 26, 27]) assert.ok(sample(t)[0] < 32)
    map.dispose()
  }
  const speed = (t) => director(t - 1 / 48).eye.distanceTo(director(t + 1 / 48).eye) * 24
  assert.ok(speed(23.35) > 6 * speed(26))
  assert.ok(director(26).fov > director(23.25).fov + 12)
})
test('the waterfront reserve is continuous across the antipode and free of random towers', () => {
  for (let x = -720; x < 720; x++) {
    const s = antipode + x
    assert.ok(bank(x, -1) < river(x) && river(x) < bank(x, 1))
    assert.ok(Math.abs(river(x) - river(x + 1)) < 1.3)
    for (const z of [bank(x, -1), river(x), bank(x, 1)]) {
      assert.ok(reserve(s, z) && reserve(s - tau * R, z))
      assert.ok(!reserve(s, z + 140))
    }
  }
})
test('the river approach stays clear of the landmark structures and bridges', () => {
  const g = new Group(),
    b = new Batch()
  const mat = new MeshStandardMaterial()
  const facades = Object.assign(Array(6).fill(mat), { near: () => mat })
  const maps = { meadow: new Texture(), panels: new Texture() }
  waterfront(g, b, facades, 0, maps)
  skyline(b, facades, maps)
  assert.ok(b.finish(g) > 1000)
  const inv = new Matrix4(),
    center = new Vector3(),
    position = new Vector3()
  const path = Array.from({ length: 193 }, (_, i) => director(32 + i / 24).eye)
  for (const obj of g.children) {
    if (!obj.isInstancedMesh) continue
    for (let i = 0; i < obj.count; i++) {
      obj.getMatrixAt(i, inv)
      center.setFromMatrixPosition(inv)
      assert.ok(center.toArray().every(Number.isFinite))
      if (Math.abs(center.x) > 120 || center.y > 370) continue
      inv.invert()
      for (const p of path) {
        position.copy(p).applyMatrix4(inv)
        const { x, y, z } = position
        assert.ok(Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) > 0.5)
      }
    }
  }
})
