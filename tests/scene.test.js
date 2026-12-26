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
import { districtLights } from '../src/beacons.js'
import { population, place, streetLife } from '../src/residents.js'
import { timetable, driving, crossingTraffic } from '../src/crossing.js'
import { wave, riverSurface } from '../src/water.js'
import { archHeight, channel, halfWidth, waterLevel } from '../src/channel.js'
import { routes, sailing } from '../src/ferries.js'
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
test('deterministic lots and eight navigation markers', () => {
  const a = rng(5),
    b = rng(5)
  for (let i = 0; i < 500; i++) assert.equal(a(), b())
  assert.equal(shots.length, 8)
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
  assert.ok(director(88.8).eye.z < -2200)
  for (let frame = 1; frame < 89 * 24; frame++) {
    const a = director((frame - 1) / 24),
      b = director(frame / 24)
    assert.ok(a.eye.distanceTo(b.eye) < 13)
    assert.ok(a.aim.sub(a.eye).angleTo(b.aim.sub(b.eye)) < 0.041)
    if (frame < 88 * 24) assert.equal(b.exposure, 1)
  }
  for (const cut of [89, 102]) {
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
  const maps = {
    meadow: new Texture(),
    panels: new Texture(),
    foliage: new Texture(),
    lobby: new Texture(),
    cafe: new Texture(),
    bus: new Texture(),
    street: new Texture(),
  }
  waterfront(g, b, facades, 0, maps)
  skyline(b, facades, maps)
  assert.ok(b.finish(g) > 1000)
  const inv = new Matrix4(),
    center = new Vector3(),
    position = new Vector3()
  const path = Array.from({ length: 1177 }, (_, i) => director(30 + i / 24).eye)
  for (const obj of g.children) {
    if (!obj.isInstancedMesh) continue
    for (let i = 0; i < obj.count; i++) {
      obj.getMatrixAt(i, inv)
      center.setFromMatrixPosition(inv)
      assert.ok(center.toArray().every(Number.isFinite))
      if (Math.abs(center.x) > 205 || center.y < 65) continue
      inv.invert()
      for (const p of path) {
        position.copy(p).applyMatrix4(inv)
        const { x, y, z } = position
        assert.ok(Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) > 0.5)
      }
    }
  }
})

test('water and ferry routes move continuously and are reproducible on seek', () => {
  assert.ok(routes.some((r) => r[1] > 0) && routes.some((r) => r[1] < 0))
  for (const route of routes) {
    const a = sailing(route, 41)
    assert.deepEqual(a, sailing(route, 41))
    assert.ok(Math.abs(a.x - sailing(route, 42).x) > 0.8)
    assert.ok(Math.abs(a.offset) < halfWidth(a.x) - 2)
  }
  const scene = new Group()
  const update = riverSurface(scene, true, 2)
  const water = scene.children[0]
  const { position, normal } = water.geometry.attributes
  const camera = { position: director(45).eye }
  update(44, camera)
  const start = position.array.slice(),
    slopes = normal.array.slice(),
    uv = water.material.normalMap.offset.clone()
  update(45, camera)
  assert.ok(position.array.some((n, i) => Math.abs(n - start[i]) > 0.009))
  assert.ok(normal.array.some((n, i) => Math.abs(n - slopes[i]) > 0.009))
  assert.ok(uv.distanceTo(water.material.normalMap.offset) > 0.04)
  update(44, camera)
  assert.deepEqual(position.array, start)
  assert.deepEqual(normal.array, slopes)
  assert.deepEqual(water.material.normalMap.offset, uv)
  water.geometry.dispose()
  water.material.normalMap.dispose()
  water.material.dispose()
})

test('the roll settles above the river and the camera crosses beneath the deck, clear of traffic', () => {
  assert.ok(Math.abs(director(27.7).roll) < 0.01)
  assert.ok(Math.abs(director(38).roll - Math.PI) < 0.4)
  let under = 0
  for (let f = 28 * 24; f <= 56 * 24; f++) {
    const t = f / 24
    const { eye, roll } = director(t)
    assert.ok(Math.abs(roll - director(t - 1 / 24).roll) < 0.035)
    if (t < 38 || t > 49.6) continue
    const x = Math.atan2(-eye.x, eye.y) * R
    const h = R - Math.hypot(eye.x, eye.y)
    assert.ok(Math.abs(eye.z - river(x)) < halfWidth(x) * 0.1)
    assert.ok(h - waterLevel - wave(x, eye.z, t) > 0.34)
    if (Math.abs(x - 65) < 3.5) {
      const k = (eye.z - river(65)) / (halfWidth(65) + 8)
      assert.ok(archHeight(65, k) - 0.5 - h > 0.9)
      under++
    }
    for (const route of routes) {
      const ship = sailing(route, t)
      assert.ok(eye.distanceTo(channel(ship.x, ship.offset)) > 2)
    }
  }
  assert.ok(under >= 30)
})

test('under the bridge, across the quay and down the road without touching walkers or vehicles', () => {
  const people = population(),
    fleet = timetable()
  assert.ok(
    people.some((p) => p.mode === 'sit') &&
      people.some((p) => p.zone === 'bus') &&
      people.some((p) => p.zone === 'dock'),
  )
  assert.ok(fleet.some((p) => p.bus && p.speed > 0) && fleet.some((p) => p.bus && p.speed < 0))
  for (let i = 0; i <= 79 * 24; i++) {
    const t = i / 24
    if (t > 18 && t < 35) continue
    const { eye } = director(t)
    const x = Math.atan2(-eye.x, eye.y) * R
    if (t >= 56.2 && t <= 67) {
      const u = bank(x, -1) - eye.z
      assert.ok(u > 2.07 && u < 3.22)
      assert.ok(R - Math.hypot(eye.x, eye.y) - 1.116 > 0.16)
    }
    if (t >= 46 && t < 54) {
      for (const route of routes) {
        const { x, offset } = sailing(route, t)
        assert.ok(eye.distanceTo(channel(x, offset)) > 2)
      }
    }
    for (const p of people) {
      const { pos, up } = place(p, t)
      assert.ok(eye.distanceTo(pos.addScaledVector(up, 0.16)) > 0.25)
    }
    for (const route of fleet) {
      const { pos, dir, side } = driving(route, t)
      const delta = eye.clone().sub(pos)
      if (delta.length() > 1) continue
      const ahead = Math.abs(delta.dot(dir)),
        beside = Math.abs(delta.dot(side))
      const over = delta.dot(dir.clone().cross(side))
      assert.ok(
        ahead > (route.bus ? 0.69 : 0.26) ||
          beside > (route.bus ? 0.16 : 0.12) ||
          over > (route.bus ? 0.42 : 0.21),
      )
    }
  }
})
test('quayside poses and vehicle transforms survive a seek away from the street and back', () => {
  for (const quality of [0, 2]) {
    const g = new Group()
    const pose = streetLife(g, quality),
      drive = crossingTraffic(g)
    function sample(t) {
      pose(t, { position: director(t).eye })
      drive(t)
      return g.children.map(({ instanceMatrix, count }) => {
        assert.ok(count <= instanceMatrix.count)
        const matrices = instanceMatrix.array.slice(0, count * 16)
        assert.ok(matrices.every(Number.isFinite))
        return matrices
      })
    }
    const initial = sample(60)
    assert.ok(initial.every((batch) => batch.length > 0))
    const next = sample(60.5)
    assert.ok(next.every((batch, i) => batch.some((val, j) => initial[i][j] !== val)))
    sample(77)
    assert.deepEqual(sample(60), initial)
  }
})

test('walkers and vehicles move while the night light field stays anchored', () => {
  const t = 57,
    walkers = population().filter((p) => p.mode === 'walk')
  assert.deepEqual(population(), population())
  for (const p of walkers) {
    assert.ok(place(p, t).pos.distanceTo(place(p, t + 1).pos) > 0.07)
  }
  for (const v of timetable()) {
    const { pos, dir } = driving(v, t)
    assert.ok(Math.abs(dir.length() - 1) < 1e-7)
    assert.ok(pos.distanceTo(driving(v, t + 1).pos) > 0.65)
  }
  const g = new Group(),
    lamp = districtLights(g, 1)
  lamp.roof(1, 80, 300, 6, 7)
  const update = lamp.install()
  update(0)
  const sprite = g.getObjectByName('Occupied districts')
  assert.ok(sprite.count > 5000 && sprite.material.depthTest && !sprite.material.depthWrite)
  const count = sprite.count
  update(1)
  assert.equal(sprite.count, count)
  assert.equal(director(72).night, 0)
  assert.equal(director(78).night, 1)
})
