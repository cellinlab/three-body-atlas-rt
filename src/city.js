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
// A low-polygon crown with broken edges and vertex shading at leaf-cluster scale.
function canopy(seed) {
  const rand = rng(seed)
  const geo = new T.IcosahedronGeometry(0.5, 2)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const v = V().fromBufferAttribute(pos, i)
    const fac = 1 + 0.19 * Math.sin(v.x * 38 + seed) * Math.sin(v.z * 27 + v.y * 20)
    pos.setXYZ(i, v.x * fac, v.y * fac, v.z * fac)
  }
  geo.computeVertexNormals()
  return geo
}
const leaves = [canopy(448), canopy(13), canopy(195)]
const amber = light(0xff9943, 3.6),
  ivory = light(0xffe6ad, 3.8),
  cool = light(0x99d9ff, 2.6)
const red = light(0xff2c0c, 6),
  rail = alloy(0x88949a),
  crown = alloy(0x465966, 0.64)
const dark = alloy(0x152033, 0.24, 0.69),
  stone = alloy(0x92918c, 0.16, 0.73)
const roadRng = rng(907)
const surface = texture(512, 512, (x, y) => {
  const k = roadRng() * 58 + 28 + 7 * Math.sin(x * 0.27) + 4 * Math.sin(x * 0.044)
  return [k, k + 4, k + 8]
})
surface.repeat.set(1, 410)
const asphalt = alloy(0x91a9b3, 0.12, 0.68, {
  map: surface,
  roughnessMap: surface,
  bumpMap: surface,
  bumpScale: 0.005,
})
const trunks = alloy(0x422e20, 0.09),
  foliage = [0x223728, 0x495529, 0x293f35, 0x526044].map((c) => alloy(c, 0.01, 0.82))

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
  const glass = facades[style],
    neon = rand() > 0.47 ? amber : cool
  const piece = (mat, y, width, height, depth, g = shape) => batch.block(mat, s, y, z, width, height, depth, g)
  piece(glass, h / 2, w, h, d)
  if (!detail) return
  piece(crown, h + 0.08, w * 1.02, 0.25, d * 1.02)
  piece(rand() < 0.5 ? stone : dark, h + 0.41, w * 0.57, 0.67, d * 0.6)
  if (h < 15 && !hero) return
  const top = h * (0.06 + rand() * 0.24)
  piece(glass, h + top / 2, w * 0.72, top, d * 0.72)
  piece(crown, h + top, w * 0.76, 0.45, d * 0.76)
  piece(neon, h + top - 0.32, w * 0.751, 0.14, d * 0.751)
  piece(dark, h + top + 0.34, w * 0.56, 0.42, d * 0.56)
  if (h > 33 || hero) {
    const spire = top * (0.5 + rand())
    piece(rail, h + top + spire * 0.5, 0.17, spire, 0.17, pin)
    piece(red, h + top + spire, 0.23, 0.24, 0.23, ball)
    const floors = hero ? 12 : 3
    for (let i = 1; i <= floors; i++) {
      const y = (h * i) / (floors + 1)
      piece(i % 3 === 1 ? crown : rail, y, w * 1.04, 0.18, d * 1.04)
      if (i % 4 === 0) piece(neon, y + 0.17, w * 1.015, 0.105, d * 1.015)
    }
    if (!round)
      for (const dir of [-1, 1])
        for (const end of [-1, 1]) {
          batch.block(rail, s + dir * w * 0.484, h * 0.5, z + end * d * 0.492, 0.32, h + 1, 0.38)
          if (hero) batch.block(neon, s + dir * w * 0.485, h * 0.68, z + end * d * 0.512, 0.115, h * 0.65, 0.14)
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
export function buildCity(city, quality) {
  ground(city)
  const rand = rng(63482),
    b = new Batch(),
    facades = Array.from({ length: 6 }, (_, i) => facade(i))
  const towers = [
    [-83, 733, 14, 15, 88],
    [105, 690, 18, 16, 129],
    [58, 605, 10, 10, 70],
    [131, 681, 12, 11, 68],
    [-99, 465, 15, 12, 91],
    [-59, 477, 9, 12, 64],
    [48, 245, 15, 16, 85],
  ]
  for (const args of towers) tower(b, facades, rand, ...args, true, true)
  const cells = quality === 0 ? 110 : 154
  for (let i = 0; i < cells; i++) {
    const s = (i / cells - 0.5) * arc
    for (let j = 0; j < 214; j++) {
      const z = j * 21 - 2235
      const curved = (s + arc) % arc
      const street = Math.round((curved - 94) / 162)
      if (
        street >= 0 &&
        street < 14 &&
        Math.abs(
          curved - (94 + 162 * street + 45 * Math.sin(z * 0.006 + street) + 19 * Math.sin(z * 0.014 + 2 * street)),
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
        const h = 2 + Math.pow(rand(), 2.6) * (5 + Math.pow(density, 2) * 57)
        tower(b, facades, rand, x, p, w, d, h, near || h > 34 || (quality === 2 && h > 20))
      }
    }
  }
  // The ordinary street and tree canopy follow local gravity, including overhead.
  for (let i = 0; i < 17; i++) {
    const z = -2080 + i * 260
    for (const delta of [-1.2, 1.2]) ring(city, 398.1, z + delta, 0.148, i % 3 ? amber : ivory)
    ring(city, 399, z, 1.68, dark)
  }
  for (let i = 1; i < 44; i++) {
    const s = (i / 44) * arc
    b.block(i % 4 === 0 ? ivory : amber, s, 0.6, 0, 0.26, 0.18, length)
    b.block(dark, s, 0.23, 0, 3.9, 0.37, length)
  }
  const road = (mat, offset, h, w, t, z1, z2) =>
    b.beam(mat, floor(boulevard(z1) + offset, h, z1), floor(boulevard(z2) + offset, h, z2), w, t)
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
    strip(amber, 1 + sign * 2.38, 1.06, 0.038)
    strip(ivory, 1 + sign * 0.14, 1.05, 0.021)
    strip(rail, sign * 12, 4.2, 3.6)
    strip(stone, sign * 12, 4.03, 3.6)
    strip(dark, sign * 12, 4.32, 3)
    strip(sign > 0 ? amber : cool, sign * 12 - sign * 1.45, 4.44, 0.15)
    for (let j = 0; j < 540; j++) {
      const z = -2200 + j * 8,
        s = boulevard(z)
      b.block(stone, s + sign * 12, 2.07, z, 0.52, 4.16, 0.8)
      b.block(rail, s + sign * 12, 4.1, z, 3.7, 0.38, 1.56)
      b.beam(dark, floor(s + sign * 12, 3.94, z), floor(boulevard(z + 8) + sign * 12, 3.94, z + 8), 0.63, 0.44)
      for (const edge of [-1, 1])
        b.beam(rail, floor(s + sign * 12, 2.5, z), floor(s + sign * 12 + edge * 1.5, 4.1, z), 0.23, 0.6)
      if (z < 0 || z > 1040) continue
      b.block(crown, s + 1 + sign * 2.71, 2.04, z, 0.06, 2.1, 0.06, pin)
      b.block(ivory, s + 1 + sign * 2.45, 3.1, z, 0.59, 0.056, 0.098)
      for (let m = 0; m < 4; m++) {
        const p = z + 2 * m
        const a = boulevard(p) + sign * 5.45 + rand() - 0.5
        const h = 0.76 + rand() * 0.96
        b.block(trunks, a, 0.96, p, 0.07, 1.15, 0.07, pin)
        b.block(foliage[m], a, h * 0.38 + 1.14, p, h * 0.86, h * 0.96, h * 0.88, leaves[m % 3])
        if (quality > 0)
          b.block(
            foliage[(m + 1) % 4],
            a + 0.38,
            h * 0.33 + 1.1,
            p + 0.22,
            h * 0.65,
            h * 0.68,
            h * 0.64,
            leaves[(m + 1) % 3],
          )
        for (const lane of [0.72, 1.26, 1.8]) road(stone, 1 + lane * sign, 1.017, 0.025, 0.006, p, p + 0.77)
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
    b.block(foliage[j % 3], boulevard(z) + 1, 1.12, z, 0.32, 0.21, 1.61)
    b.block(crown, boulevard(z) + 1, 1.2, z, 0.056, 0.32, 0.056)
    b.block(amber, boulevard(z) + 1, 1.37, z, 0.08, 0.044, 0.08)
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
      const h = i === 0 ? 6 : 2
      b.beam(asphalt, floor(s, h, z), floor(x, h, z + 14), 3.9, 1)
      b.beam(amber, floor(s - 1, h + 0.56, z), floor(x - 1, h + 0.56, z + 14), 0.42)
      b.beam(i % 2 ? ivory : red, floor(s + 1, h + 0.56, z), floor(x + 1, h + 0.56, z + 14), 0.31)
      if (i === 0) b.block(rail, s, h / 2, z, 0.64, h, 0.64)
    }
  }
  return b.finish(city)
}
