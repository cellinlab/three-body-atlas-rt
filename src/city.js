import { waterfront, skyline, reserve, landmarkSite, opposite } from './waterfront.js'
import { frontage, tile } from './materials.js'
import * as T from 'three/webgpu'
import {
  R,
  tau,
  length,
  floor,
  rng,
  V,
  mesh,
  Batch,
  alloy,
  light,
  oct,
  pin,
  cube,
  ball,
  texture,
  facade,
  ring,
} from './kit.js'

export const boulevard = (z) => 21 * Math.sin(z * 0.009 - 1.8) + 9 * Math.sin(z * 0.021)
const arc = tau * R
const amber = light(0xffac63, 1.67),
  ivory = light(0xffedcd, 2.15),
  cool = light(0xb5e3ff, 1.26)
const red = light(0xff2c0c, 6),
  rail = alloy(0x88949a),
  crown = alloy(0x465966, 0.64)
const dark = alloy(0x152033, 0.24, 0.69),
  stone = alloy(0x92918c, 0.16, 0.73)
const trunks = alloy(0x45362a, 0.04),
  foliage = [0x26372a, 0x43502c, 0x293f35].map((c) => alloy(c, 0.01, 0.88))

function ground(city) {
  const r = rng(89)
  const blocks = Array.from({ length: 256 }, () => r())
  const circuits = texture(1024, 1024, (x, y) => {
    const dx = x % 64,
      dy = y % 64,
      b = blocks[(y >> 6) * 16 + (x >> 6)]
    if (dx < 4 || dy < 5) return [25, 29, 30]
    if (dx === 5 || dy === 7) return r() > 0.4 ? [126, 101, 64] : [36, 34, 32]
    if ((dx % 9 === 1 || dy % 12 === 0) && b > 0.23 && r() < 0.3) return [210, 177, 139]
    if (b < 0.17) return [14, 32 + r() * 16, 18]
    const n = dx % 12 > 2 && dy % 19 > 4 ? 40 * b : 0
    const k = 13 + r() * 17 + n
    return [k * 0.75, k, k * 1.2]
  })
  circuits.repeat.set(11, 20)
  const base = alloy(0x818994, 0.24, 0.67, {
    map: circuits,
    emissiveMap: circuits,
    emissive: 0xfbb380,
    emissiveIntensity: 0.78,
    side: T.BackSide,
  })
  const shell = mesh(city, new T.CylinderGeometry(R + 0.08, R + 0.08, length, 512, 1, true), base)
  shell.rotation.x = Math.PI / 2
  shell.castShadow = false
}

// Every district has a different occupied area, silhouette and setback rhythm.
function tower(batch, facades, rand, s, z, w, d, h, detail, hero = false) {
  const round = rand() < 0.16,
    shape = round ? oct : cube
  const style = h < 13 ? 0 : h < 29 ? 1 + Math.floor(rand() * 2) : 2 + Math.floor(rand() * 4)
  const glass =
      hero || (detail && Math.abs(s) < 175 && z > 280 && z < 930)
        ? facades.near(h, w, round)
        : facades[style],
    neon = rand() > 0.47 ? amber : cool
  const piece = (mat, y, width, height, depth, g = shape) =>
    batch.block(mat, s, y, z, width, height, depth, g)
  // More variety on smaller parcels without multiplying the number of batches.
  const type = Math.abs(Math.round(s * 3 + z)) % 9
  if (!hero && h > 8 && type < 3) {
    const height = h * 0.28
    piece(glass, h * 0.36, w, h * 0.72, d)
    piece(crown, h * 0.72, w * 1.045, 0.24, d * 1.045)
    batch.block(
      glass,
      s,
      h - height / 2,
      z,
      w * 0.71,
      height,
      d * 0.71,
      type === 2 ? oct : shape,
      type === 1 ? 0.42 : 0,
    )
    batch.roof?.(s,h+.15,z,w,d)
    piece(rail, h, w * 0.73, 0.26, d * 0.73, type === 2 ? oct : shape)
    return
  }
  piece(glass, h / 2, w, h, d)
  if (!detail) {batch.roof?.(s,h,z,w,d);return}
  piece(crown, h + 0.08, w * 1.02, 0.25, d * 1.02)
  piece(rand() < 0.5 ? stone : dark, h + 0.41, w * 0.57, 0.67, d * 0.6)
  if (h < 15 && !hero) {batch.roof?.(s,h+.78,z,w,d);return}
  const top = h * (0.06 + rand() * 0.24)
  piece(hero ? facades.near(top, w * 0.72, round) : glass, h + top / 2, w * 0.72, top, d * 0.72)
  batch.roof?.(s,h+top+.58,z,w,d)
  piece(crown, h + top, w * 0.76, 0.45, d * 0.76)
  piece(neon, h + top - 0.32, w * 0.751, 0.046, d * 0.751)
  piece(dark, h + top + 0.34, w * 0.56, 0.42, d * 0.56)
  if (h > 33 || hero) {
    const spire = top * (0.5 + rand())
    piece(rail, h + top + spire * 0.5, 0.17, spire, 0.17, pin)
    piece(red, h + top + spire, 0.095, 0.105, 0.095, ball)
    const floors = hero ? 12 : 3
    for (let i = 1; i <= floors; i++) {
      const y = (h * i) / (floors + 1)
      piece(i % 3 === 1 ? crown : rail, y, w * 1.04, 0.18, d * 1.04)
      if (i % 4 === 0) piece(neon, y + 0.17, w * 1.015, 0.034, d * 1.015)
    }
    if (!round)
      for (const dir of [-1, 1])
        for (const end of [-1, 1]) {
          batch.block(rail, s + dir * w * 0.484, h * 0.5, z + end * d * 0.492, 0.32, h + 1, 0.38)
        }
    if (hero) {
      for (let j = 0; j < 8; j++) {
        const x = (rand() - 0.5) * w * 0.45,
          off = (rand() - 0.5) * d * 0.45
        const height = 0.8 + rand() * 3.4
        batch.block(stone, s + x, h + top + height / 2, z + off, 0.54, height, 0.6)
      }
      piece(neon, h + top + 0.08, w * 0.76, 0.17, d * 0.76)
      for (let k = 0; k < 6; k++) {
        const y = h * (0.2 + k * 0.107)
        piece(dark, y - 0.12, w * 1.02, 0.8, d * 1.02)
        for (let j = 0; j < 3; j++) piece(rail, y + 0.14 * j, w * 1.04, 0.051, d * 1.04)
      }
      const y = h + 0.48
      for (let j = -2; j <= 2; j++)
        batch.block(rail, s + j * w * 0.17, y * 0.51, z + d * 0.51, 0.15, y * 0.99, 0.27)
    }
  }
}
export function buildCity(city, quality, maps, lights) {
  const surface = tile(maps.street, 8, 7500)
  const ripple = rng(41)
  const damp = texture(
    512,
    512,
    (x, y) => {
      const r = 202 + Math.sin(x * 0.17 + Math.sin(y * 0.11)) * 19 + Math.cos(x * 0.98) * 8 + ripple() * 23
      return [r, r, r]
    },
    false,
  )
  damp.repeat.set(2, 710)
  const asphalt = alloy(0xb2bfc9, 0.09, 0.409, {
    map: surface,
    roughnessMap: damp,
    bumpMap: surface,
    bumpScale: 0.0035,
  })
  const paint = alloy(0xd3d2c5, 0.04, 0.58, { emissive: 0x544f41, emissiveIntensity: 0.57 })
  const cladding = alloy(0x66727b, 0.36, 0.55, { map: maps.panels, bumpMap: maps.panels, bumpScale: 0.008 })
  const lobby = alloy(0x747a80, 0.28, 0.29, {
    map: maps.lobby,
    emissiveMap: maps.lobby,
    emissive: 0xffebdf,
    emissiveIntensity: 1.2,
  })
  const plane = new T.PlaneGeometry()
  const trees = [0x9aada1, 0xb3bab6, 0x739391].map((c) =>
    alloy(c, 0, 0.85, {
      map: maps.foliage,
      alphaTest: 0.45,
      side: T.DoubleSide,
      emissive: 0x26302b,
      emissiveMap: maps.foliage,
    }),
  )
  const botany = rng(261)
  function tree(s, y, z, h, n = 3) {
    const angle = botany() * Math.PI
    const mat = trees[Math.floor(botany() * 3)]
    b.block(trunks, s, y + h * 0.18, z, 0.026 * h, h * 0.41, 0.026 * h, pin)
    for (let i = 0; i < n; i++)
      b.block(mat, s, y + h * 0.477, z, h * (0.79 + 0.33 * botany()), h, 1, plane, angle + (i * Math.PI) / n)
  }
  ground(city)
  const rand = rng(63482),
    b = new Batch(),
    facades = Array.from({ length: 6 }, (_, i) => facade(i))
  b.roof = lights?.roof
  facades.near = frontage(maps)
  const towers = [
    [-27, 815, 9, 10, 108],
    [29, 742, 14, 13, 76],
    [-83, 733, 14, 15, 88],
    [105, 690, 18, 16, 129],
    [58, 605, 10, 10, 70],
    [131, 681, 12, 11, 68],
    [-99, 465, 15, 12, 91],
    [-59, 477, 9, 12, 64],
    [48, 245, 15, 16, 85],
  ]
  for (const args of towers) tower(b, facades, rand, ...args, true, true)
  waterfront(city, b, facades, quality,maps)
  skyline(b, facades,maps)
  const far = rng(6325)
  for (let i = -23; i <= 23; i++) {
    const s = arc / 2 + i * 22
    for (const z of [far() * 115 - 2, far() * 105 - 156]) {
      if (landmarkSite(s, z) || reserve(s, z)) continue
      const h = 21 + far() ** 2 * 73
      tower(b, facades, far, s, z, 6 + far() * 9, 8 + far() * 6, h, true)
    }
  }
  const cells = quality === 0 ? 110 : 154
  for (let i = 0; i < cells; i++) {
    const s = (i / cells - 0.5) * arc
    for (let j = 0; j < 214; j++) {
      const z = j * 21 - 2235
      if (reserve(s, z) || landmarkSite(s, z)) continue
      const curved = (s + arc) % arc
      const street = Math.round((curved - 94) / 162)
      if (
        street >= 0 &&
        street < 14 &&
        Math.abs(
          curved -
            (94 + 162 * street + 45 * Math.sin(z * 0.006 + street) + 19 * Math.sin(z * 0.014 + 2 * street)),
        ) < 9
      )
        continue
      const near = Math.abs(s) < 320 && z > 10 && z < 1070
      const density =
        0.46 +
        0.19 * Math.sin(s * 0.035 + z * 0.009) +
        0.21 * Math.cos(z * 0.043 - s * 0.005) +
        0.11 * Math.sin((s + z) * 0.09)
      if (
        Math.abs(s - boulevard(z)) < 25 ||
        Math.abs(s + 375) < 18 ||
        towers.some(([x, y]) => Math.abs(s - x) < 17 && Math.abs(z - y) < 19)
      )
        continue
      const count = near ? 4 : quality > 0 && density > 0.35 ? 2 : 1
      for (let n = 0; n < count; n++) {
        if (rand() > density + 0.52) continue
        const x = s + (count > 2 ? ((n % 2) - 0.5) * 7.6 : 0) + (rand() - 0.5) * 3
        const p = z + (count > 1 ? (Math.floor((n * 2) / count) - 0.5) * 9.6 : 0) + (rand() - 0.5) * 3
        const w = (count > 2 ? 3.1 : 5.5) * (1 + rand() * 0.97)
        const d = (count > 1 ? 3.9 : 6.9) * (1 + rand() * 0.94)
        const h =
          2 +
          Math.pow(rand(), 2.6) *
            (5 + Math.pow(density, 2) * (Math.abs(opposite(x)) < 480 && p > 30 && p < 450 ? 22 : 57))
        tower(b, facades, rand, x, p, w, d, h, near || h > 34 || (quality === 2 && h > 20))
      }
    }
  }
  // The ordinary street and tree canopy follow local gravity, including overhead.
  for (let i = 0; i < 17; i++) {
    const z = -2080 + i * 260
    if (z === 260) continue
    for (const delta of [-1.2, 1.2]) ring(city, 398.1, z + delta, 0.148, i % 3 ? amber : ivory)
    ring(city, 399, z, 1.68, dark)
  }
  for (let i = 1; i < 44; i++) {
    const s = (i / 44) * arc
    b.block(i % 4 === 0 ? ivory : amber, s, 0.6, 0, 0.26, 0.18, length)
    b.block(dark, s, 0.23, 0, 3.9, 0.37, length)
  }
  const road = (mat, offset, h, w, t, z1, z2) => {
    const a = floor(boulevard(z1) + offset, h, z1),
      c = floor(boulevard(z2) + offset, h, z2)
    const u = (boulevard((z1 + z2) / 2) + offset) / R
    b.add(mat, a.clone().lerp(c, 0.5), w, t, c.distanceTo(a), u, cube, Math.atan2(c.x - a.x, z2 - z1))
  }
  // Curved road surfaces are built as ribbons to keep the road normal radial.
  function strip(mat, x, h, w) {
    const path = [],
      tri = [],
      tex = []
    for (let i = 0; i <= 1500; i++) {
      const z = i * 3 - 2250,
        a = 2 * i
      for (const side of [-1, 1]) path.push(...floor(boulevard(z) + x + (side * w) / 2, h, z).toArray())
      tex.push(0, i / 1500, 1, i / 1500)
      if (i) tri.push(a - 2, a, a + 1, a - 2, a + 1, a - 1)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(path, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(tex, 2))
    g.setIndex(tri)
    g.computeVertexNormals()
    mesh(city, g, mat)
  }
  strip(asphalt, 1, 1, 4.76)
  strip(stone, 1, 1.04, 0.34)
  strip(foliage[2], 0, 0.41, 26)
  for (const sign of [-1, 1]) {
    strip(stone, 1 + sign * 3.03, 1.03, 1.34)
    strip(paint, 1 + sign * 2.3, 1.007, 0.015)
    strip(paint, 1 + sign * 0.205, 1.006, 0.014)
    strip(rail, sign * 12, 4.2, 3.6)
    strip(stone, sign * 12, 4.03, 3.6)
    strip(dark, sign * 12, 4.32, 3)
    strip(sign > 0 ? amber : cool, sign * 12 - sign * 1.45, 4.44, 0.038)
    for (let j = 0; j < 540; j++) {
      const z = -2200 + j * 8,
        s = boulevard(z)
      b.block(stone, s + sign * 12, 2.07, z, 0.52, 4.16, 0.8)
      b.block(rail, s + sign * 12, 4.1, z, 3.7, 0.38, 1.56)
      b.beam(
        dark,
        floor(s + sign * 12, 3.94, z),
        floor(boulevard(z + 8) + sign * 12, 3.94, z + 8),
        0.63,
        0.44,
      )
      for (const edge of [-1, 1])
        b.beam(rail, floor(s + sign * 12, 2.5, z), floor(s + sign * 12 + edge * 1.5, 4.1, z), 0.23, 0.6)
      if (z < 0 || z > 1040) continue
      for (let k = 0; k < 2; k++) {
        const q = z + k * 4,
          x = curb(q, 2.59)
        b.block(crown, x, 1.565, q, 0.019, 1.1, 0.019, pin)
        b.block(rail, x, 1.125, q, 0.041, 0.23, 0.041, oct)
        b.beam(crown, floor(x, 2.105, q), floor(x - sign * 0.28, 2.21, q), 0.014)
        b.block(crown, x - sign * 0.34, 2.21, q, 0.179, 0.024, 0.048)
        b.block(ivory, x - sign * 0.34, 2.196, q, 0.164, 0.009, 0.042)
      }
      function curb(q, dx) {
        return boulevard(q) + 1 + sign * dx
      }
      for (let m = 0; m < 8; m++) {
        const p = z + m
        tree(curb(p, 3.27 + rand() * 0.36), 1.02, p, 0.67 + rand() * 0.65, quality ? 3 : 2)
        if (quality && z > 455 && z < 735) {
          tree(curb(p, 2.88), 0.973, p, 0.29 + rand() * 0.24)
          tree(curb(p + 0.43, 3.02), 0.98, p + 0.43, 0.3 + rand() * 0.21)
          road(cladding, sign * 2.405 + 1, 1.018, 0.09, 0.071, p, p + 0.993)
          for (let k = 0; k < 4; k++) {
            const u = p + k / 4
            b.block(rail, curb(u, 2.48), 1.097, u, 0.011, 0.14, 0.011, pin)
          }
          road(rail, sign * 2.48 + 1, 1.165, 0.014, 0.014, p, p + 1)
          if (m % 2 === 0) b.block(amber, curb(p, 2.45), 1.128, p, 0.016, 0.026, 0.014)
        }
        for (const lane of [0.72, 1.26, 1.8])
          road(paint, 1 + lane * sign, 1.007, 0.018, 0.002, p + 0.35, p + 0.82)
      }
    }
  }
  for (let i = 0; i < 21; i++) {
    const z = i * 175 - 1720
    if (z > 400 && z < 600) continue
    const s = boulevard(z)
    for (let j = -10; j < 10; j++) {
      const a = s + j * 5
      b.beam(rail, floor(a, 7, z), floor(a + 5, 7, z), 1.6, 1.6)
      b.beam(amber, floor(a, 8, z + 0.71), floor(a + 5, 8, z + 0.71), 0.19)
      if (Math.abs(j) === 4) b.block(stone, a, 4, z, 1.3, 8, 1.3)
    }
  }
  for (let j = 0; j < 390; j++) {
    const z = 340 + j * 1.6
    const mid = (curb) => boulevard(curb) + 1
    road(cladding, 1, 1.055, 0.33, 0.08, z, z + 1.594)
    for (let k = 0; k < 5; k++) {
      const p = z + k * 0.32
      tree(mid(p) + rand() * 0.08 - 0.04, 1.04, p, 0.26 + rand() * 0.2, 2)
    }
    b.block(crown, mid(z), 1.22, z, 0.023, 0.34, 0.023, oct)
    b.block(ivory, mid(z), 1.395, z, 0.032, 0.025, 0.032)
  }
  // A continuous station concourse behind the tree belts. Local +X faces the road on the west.
  for (let j = 0; j < 72; j++) {
    const z = 435 + 4.2 * j
    for (const dir of [-1, 1]) {
      const s = boulevard(z) + 1 + dir * 6.58,
        h = 3.1 + botany() ** 2 * 13
      const yaw = Math.atan((boulevard(z + 1) - boulevard(z - 1)) / 2)
      const bay = (m, x, y, w, dy, d) =>
        b.block(m, s + x * dir, y, z - x * dir * Math.sin(yaw), w, dy, d, cube, yaw)
      bay(
        facades.near(
          h,
          4,
          false,
          (j + (dir > 0 ? 1 : 0)) % 5 < 2 ? 'balcony' : j % 3 === 0 ? 'diagrid' : 'tower',
        ),
        0,
        1.72 + h / 2,
        4,
        h,
        4,
      )
      bay(cladding, 0, 1.71 + h, 4.12, 0.12, 4.14)
      bay(lobby, 0, 1.33, 4, 0.78, 4.02)
      bay(cladding, -0.32, 1.78, 4.3, 0.08, 4.13)
      bay(ivory, -2.34, 1.727, 0.025, 0.017, 3.93)
      for (let k = 1; k < h * 2; k++)
        if (k % 4 === 0 || j % 4 === 0)
          bay(k % 4 === 0 ? cladding : crown, 0, 1.79 + k / 2, 4.18, 0.046, 4.12)
      for (let k = -2; k <= 2; k++) {
        const d = k * 0.92
        b.block(
          crown,
          s - 2.04 * dir + d * Math.sin(yaw),
          1 + h / 2,
          z + d + dir * 2 * Math.sin(yaw),
          0.09,
          h + 1.5,
          0.08,
          cube,
          yaw,
        )
      }
      for (let k = 0; k < 5; k++)
        b.block(cladding, s + botany() * 2 - 1, h + 1.93, z + botany() * 2 - 1, 0.39, 0.47, 0.48)
    }
  }
  // Low-rise shop fronts close the gaps between towers and the tree-lined boulevard.
  const shops = rng(307)
  for (let z = -400; z < 1080; z += 6)
    for (const dir of [-1, 1]) {
      const x = boulevard(z) + dir * (18.6 + shops() * 2),
        h = 1 + shops() ** 2 * 8
      b.block(facades[0], x, h / 2, z, 6, h, 5)
      b.block(stone, x, h + 0.14, z, 6.25, 0.3, 5.18)
      b.block(shops() > 0.3 ? amber : cool, x - dir * 3.02, 1.03, z, 0.16, 0.156, 4.75)
      for (let k = 0; k < 6; k++)
        b.block(dark, x + shops() * 4 - 2, h + 0.4, z + shops() * 4 - 2, 0.77, 0.42, 0.91)
    }
  // Continuous curved traffic arteries, displaced from the orthogonal district grid.
  for (let i = 0; i < 14; i++) {
    const route = (z) => 94 + 162 * i + 45 * Math.sin(z * 0.006 + i) + 19 * Math.sin(z * 0.014 + 2 * i)
    for (let z = -2190; z < 2190; z += 14) {
      const s = route(z),
        x = route(z + 14)
      if (reserve(s, z) || reserve(x, z + 14)) continue
      const h = i === 0 ? 6 : 2
      b.beam(dark, floor(s, h, z), floor(x, h, z + 14), 3.9, 1)
      b.beam(amber, floor(s - 1, h + 0.56, z), floor(x - 1, h + 0.56, z + 14), 0.115)
      b.beam(i % 2 ? ivory : red, floor(s + 1, h + 0.56, z), floor(x + 1, h + 0.56, z + 14), 0.086)
      if (i === 0) b.block(rail, s, h / 2, z, 0.64, h, 0.64)
    }
  }
  return b.finish(city)
}
