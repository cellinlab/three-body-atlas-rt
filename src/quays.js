import * as T from 'three/webgpu'
import { rng, cube, pin, oct, alloy, light, R, floor, V } from './kit.js'
import { antipode, bank, halfWidth, river, archHeight } from './channel.js'
import { tile } from './materials.js'

const structural = alloy(0x40525e, 0.58, 0.37, { emissive: 0x23333c, emissiveIntensity: 0.76 })
const basalt = alloy(0x263037, 0.13, 0.68)
const sill = alloy(0xc3bfae, 0.21, 0.48)
const bronze = alloy(0x96663c, 0.56, 0.35)
const graphite = alloy(0x1e2a32, 0.3, 0.49)
const frame = alloy(0x567884, 0.64, 0.19)
const amber = light(0xffa04a, 2.72),
  cafe = light(0xffd497, 2.66),
  ice = light(0xa5e5ff, 1.95)
const trunk = alloy(0x453327, 0.08, 0.7)
const plane = new T.PlaneGeometry()
const cylinder = new T.CylinderGeometry(0.5, 0.5, 1, 24)
export function riverTrees(b, maps) {
  const species = [0xc1cbc6, 0x829f98, 0xb5a680, 0x728873].map((c) =>
    alloy(c, 0, 0.83, {
      map: maps.foliage,
      alphaTest: 0.48,
      side: T.DoubleSide,
      emissiveMap: maps.foliage,
      emissive: c,
      emissiveIntensity: 0.18,
    }),
  )
  const rand = rng(6719)
  return (x, z, h, base = 0.88) => {
    const mat = species[Math.floor(rand() * species.length)]
    const yaw = rand() * Math.PI,
      s = antipode + x
    b.block(trunk, s, base + h * 0.22, z, h * 0.026, h * 0.48, h * 0.026, pin)
    for (let j = 0; j < 3; j++) {
      const a = yaw + (j * Math.PI) / 3
      b.block(mat, s, base + h * 0.49, z, h * (0.83 + rand() * 0.28), h, 1, plane, a)
    }
  }
}

// The tangent frame is evaluated per parcel. Follow the curved embankment,
// so that the glazed ground floor, lintels and roof garden meet at every corner.
export function quays(b, maps, facades) {
  const rand = rng(5813),
    tree = riverTrees(b, maps)
  const lobby = alloy(0x989899, 0.26, 0.3, {
    map: maps.lobby,
    emissiveMap: maps.lobby,
    emissive: 0xffcc9a,
    emissiveIntensity: 1.31,
  })
  const metal = tile(maps.panels, 2, 1)
  const wall = alloy(0x757f84, 0.35, 0.59, { map: metal, bumpMap: metal, bumpScale: 0.018 })
  const axis = (x, h, z) => floor(antipode + x, h, z)
  for (const side of [-1, 1]) {
    const edge = (x, h, u) => axis(x, h, bank(x, side) + side * u)
    for (let i = -210; i < 365; i++) {
      const x = i * 0.5,
        q = x + 0.5
      if (side < 0 && x >= 16 && x < 23) continue
      b.beam(wall, edge(x, 0.991, 0.1), edge(q, 0.991, 0.1), 0.32, 0.29)
      for (const h of [1.18, 1.264]) b.beam(structural, edge(x, h, 0.45), edge(q, h, 0.45), 0.014)
      b.block(sill, antipode + x, 1.19, bank(x, side) + side * 0.45, 0.019, 0.19, 0.019)
      if (i % 5 !== 0) continue
      if (Math.abs(x - 65) < 5 || (side < 0 && x >= -45 && x < 29)) continue
      const z = bank(x, side) + side * 2.63
      b.block(structural, antipode + x, 1.45, z, 0.031, 0.93, 0.031, pin)
      b.block(bronze, antipode + x, 1.93, z, 0.064, 0.094, 0.094, oct)
      b.block(cafe, antipode + x, 1.861, z, 0.08, 0.095, 0.082, pin)
      if (i % 10 === 0) tree(x + 0.9, z + side * 0.95, 1.2 + rand() * 0.84, 1.02)
    }
    for (let x = -86 + side * 2, parcel = 0; x <= 166; parcel++) {
      const w = 4.3 + rand() * 4.8
      x += w + 1.4 + rand() ** 2 * 3.8
      if (
        Math.abs(x - 65) < 11 ||
        Math.abs(x + 81) < 9 ||
        (Math.abs(x - 43) < 9 && side < 0) ||
        (Math.abs(x - 110) < 12 && side > 0)
      )
        continue
      const z = bank(x, side) + side * (7 + rand() * 2.1 + (side < 0 && x > -47 && x < 29 ? 6 : 0))
      const slope = (bank(x + 1, side) - bank(x - 1, side)) * 0.5
      const theta = (x + antipode) / R,
        yaw = -Math.atan(slope)
      const pt = (u, h, v) => {
        const a = Math.cos(yaw) * u + Math.sin(yaw) * v
        return axis(x, h, z).add(
          V(Math.cos(theta) * a, Math.sin(theta) * a, -Math.sin(yaw) * u + Math.cos(yaw) * v),
        )
      }
      const box = (m, u, h, v, sx, sy, sz, geo = cube) => b.add(m, pt(u, h, v), sx, sy, sz, theta, geo, yaw)
      const ht = 2.2 + rand() ** 1.52 * 12 + (parcel % 8 === 2 ? 9 : 0)
      const facade = facades.near(
        ht,
        w,
        false,
        parcel % 5 === 1 ? 'diagrid' : parcel % 3 ? 'balcony' : 'tower',
      )
      const trim = parcel % 2 ? bronze : sill
      const neon = [amber, cafe, ice][parcel % 3]
      const d = 3.2 + rand() * 1.95
      const front = (-side * d) / 2
      box(basalt, 0, 1, 0, w + 0.56, 0.28, d + 0.8)
      box(lobby, 0, 1.62, 0, w, 1.09, d)
      box(trim, 0, 2.17, front, w + 0.32, 0.16, 1.48)
      box(neon, 0, 2.083, front - side * 0.69, w + 0.22, 0.035, 0.035)
      for (let i = 0; i <= 9; i++) {
        const u = w * (i / 9 - 0.5)
        box(structural, u, 1.62, front - side * 0.38, 0.067, 1.06, 0.082)
        if (i % 3 === 0) box(amber, u, 1.67, front - side * 0.45, 0.018, 0.45, 0.03)
      }
      const profile = parcel % 6,
        round = profile === 2
      const geo = round ? cylinder : cube
      box(facade, 0, 2.19 + ht / 2, 0, w, ht, d, geo)
      const floors = Math.ceil(ht / 0.49)
      for (let i = 0; i <= floors; i++) {
        if (profile === 1 && i % 4 !== 0) continue
        const y = 2.2 + (ht * i) / floors
        box(i % 4 === 0 ? trim : structural, 0, y, 0, w + 0.26, 0.063, d + 0.31, geo)
        if (!round && i % 5 === 2) {
          box(neon, 0, y + 0.047, front - side * 0.105, w, 0.021, 0.041)
          for (let j = 0; j < 4; j++)
            box(graphite, (w * (j - 1.5)) / 4, y + 0.14, front - side * 0.095, 0.95, 0.155, 0.15)
        }
      }
      if (!round)
        for (let k = -3; k <= 3; k++)
          box(
            profile === 1 ? trim : structural,
            (w * k) / 6,
            2.21 + ht / 2,
            front - side * 0.024,
            0.08,
            ht,
            0.16,
          )
      const roof = ht + 2.37
      b.roof?.(antipode + x, roof + 1.39, z, w, d)
      box(wall, 0, roof, 0, w + 0.3, 0.29, d + 0.35, geo)
      box(neon, 0, roof - 0.178, 0, w + 0.27, 0.06, d + 0.33, geo)
      box(frame, w * 0.08, roof + 0.61, 0, w * 0.54, 1.14, d * 0.48, geo)
      for (let k = 0; k < 6; k++)
        box(wall, w * (rand() - 0.5) * 0.34, roof + 1.28, rand() - 0.5, 0.31, 0.31, 0.47)
      if (ht > 10) box(ice, w * 0.09, roof + 1.99, 0, 0.066, 2.26, 0.066, pin)
    }
  }
  bridge(b, wall)
}

function bridge(b, wall) {
  const x = 65,
    z = river(x),
    span = halfWidth(x) + 8
  const deck = (u, k, h) => floor(antipode + x + u, archHeight(x, k) + h, z + k * span)
  for (let j = -18; j < 18; j++) {
    const t = j / 18,
      v = (j + 1) / 18
    b.beam(graphite, deck(0, t, 0.335), deck(0, v, 0.335), 5.66, 0.052)
    for (const u of [-1.47, 0, 1.47])
      b.beam(sill, deck(u, t, 0.364), deck(u, (v + t) / 2, 0.364), 0.035, 0.005)
    for (const side of [-1, 1]) {
      for (const p of [1.71, 2.93]) {
        b.beam(wall, deck(p * side, t, 0), deck(p * side, v, 0), 1.2, 0.62)
        b.beam(structural, deck(p * side, t, -0.37), deck(p * side, v, -0.37), 0.24, 0.21)
      }
      const u = 3.54 * side
      b.beam(sill, deck(u, t, 0), deck(u, v, 0), 0.13, 0.72)
      b.beam(amber, deck(u + 0.081 * side, t, -0.22), deck(u + 0.081 * side, v, -0.22), 0.061)
      b.beam(structural, deck(u, t, 0.441), deck(u, v, 0.441), 0.013)
      b.beam(structural, deck(u, t, 0.34), deck(u, t, 0.441), 0.036)
      if (j % 3 === 0) b.beam(cafe, deck(side * 2.4, t, -0.45), deck(side * 2.4, v, -0.45), 0.058)
    }
    b.beam(structural, deck(-3.5, t, -0.36), deck(3.5, t, -0.36), 0.17, 0.21)
    b.beam(graphite, deck(j % 2 ? 3 : -3, t, -0.39), deck(j % 2 ? -3 : 3, v, -0.39), 0.082)
  }
  for (const side of [-1, 1]) {
    const peak = deck(0, side * 0.61, 15.6)
    for (const u of [-3.31, 3.31]) {
      b.beam(wall, deck(u, 0.61 * side, -1.53), peak, 0.82, 0.71)
      b.beam(ice, deck(u * 1.115, 0.61 * side, -0.8), peak, 0.057)
      b.beam(structural, deck(u, 0.61 * side, -1.63), deck(u, 0.61 * side, 0), 1.69, 1.49)
      for (let j = 0; j < 14; j++) {
        const p = deck(u, (side * (j + 1)) / 15, 0.29)
        b.beam(j % 5 ? structural : cafe, peak, p, j % 5 ? 0.036 : 0.023)
      }
    }
  }
}
