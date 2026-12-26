import { tile } from './materials.js'
import * as T from 'three/webgpu'
import { R, tau, floor, rng, mesh, cube, oct, pin, alloy, light, texture } from './kit.js'

// s runs along the curved, inhabited side of the cylinder. x=0 is the
// antipode of the bus stop. Beds, footpaths and buildings share this survey.
export const antipode = Math.PI * R
export const opposite = (s) => (((s % (2 * antipode)) + 2 * antipode) % (2 * antipode)) - antipode
export const river = (x) =>
  232 + 62 * Math.sin(x * 0.009 - 0.34) + 17 * Math.sin(x * 0.021 + 0.8) + 4 * Math.sin(x * 0.04 - 0.5)
export const halfWidth = (x) => 13 + 3.8 * Math.cos(x * 0.018) + 3.1 * Math.sin(0.047 * x)
export const bank = (x, side) => river(x) + side * halfWidth(x)
export function reserve(s, z) {
  const x = opposite(s)
  return Math.abs(x) < 795 && Math.abs(z - river(x)) < halfWidth(x) + 71
}

const pearl = alloy(0x76736b, 0.31, 0.56),
  graphite = alloy(0x2a3943, 0.28, 0.6)
const gold = light(0xffbd72, 1.28),
  window = light(0xf7d698, 1.66)
const pools = alloy(0x59b7be, 0.3, 0.19, { emissive: 0x286475 })
const round = new T.CylinderGeometry(0.5, 0.5, 1, 28)
const crown = new T.IcosahedronGeometry(0.5, 0)
const cone = new T.ConeGeometry(0.5, 1, 8)
const gable = new T.CylinderGeometry(0.001, 0.5, 1, 4).rotateY(Math.PI / 4).scale(Math.SQRT2, 1, Math.SQRT2)
const conservatory = new T.SphereGeometry(0.5, 24, 12, 0, tau, 0, Math.PI / 2)
const lawn = alloy(0x263a29, 0.01, 0.93, { emissive: 0x203916, emissiveIntensity: 0.76 })
const path = alloy(0x756752, 0.06, 0.71)
const groves = [0x244330, 0x3c562c, 0x27493a, 0x17352a, 0x55633a, 0x795039].map((c) =>
  alloy(c, 0.02, 0.87, { emissive: c, emissiveIntensity: 0.21 }),
)

export function waterfront(city, b, facades, quality, maps) {
  const meadow = tile(maps.meadow, 18, 2)
  const park = alloy(0xbecccf, 0.015, 0.91, { map: meadow, bumpMap: meadow, bumpScale: 0.22 })
  const wharf = alloy(0x3c474f, 0.1, 0.64)

  const rand = rng(5412)
  const noise = texture(
    512,
    256,
    (x, y) => {
      // Wind ripples shear across the current. Break the repetition between
      // short wavelets and long swells to prevent a grid in the aerial view.
      const a = (x * tau) / 512,
        b = (y * tau) / 256
      const phase = Math.sin(a * 4 + b * 3) * 1.24 + Math.cos(9 * a - 2 * b) * 1.7
      const v =
        129 +
        59 * rand() +
        16 * Math.sin(b * 34 + 6 * a + phase * 2.1) +
        12 * Math.cos(b * 16 + 3 * a + phase) +
        14 * Math.sin(64 * b - 11 * a + Math.sin(17 * a + 4 * b) * 1.61)
      return [v * 0.63, v * 0.95, v]
    },
    false,
  )
  noise.repeat.set(18, 1)
  const water = alloy(0x2a5166, 0.38, 0.486, {
    map: noise,
    bumpMap: noise,
    bumpScale: 0.55,
    emissive: 0x26556d,
    emissiveIntensity: 0.64,
    emissiveMap: noise,
  })
  const point = (x, h, z) => floor(x + antipode, h, z)
  // A series of strips rather than one wide chord: all surface normals face the axis.
  function ribbon(mat, lo, hi, h, sections = 1) {
    const v = [],
      tex = [],
      idx = []
    for (let i = 0; i <= 800; i++) {
      const x = 2 * i - 800,
        a = lo(x),
        c = hi(x)
      for (let j = 0; j <= sections; j++) {
        v.push(...point(x, h, a + ((c - a) * j) / sections).toArray())
        tex.push(i / 800, j / sections)
        const k = i * (sections + 1) + j,
          prev = k - sections - 1
        if (i && j) idx.push(prev - 1, prev, k, prev - 1, k, k - 1)
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(tex, 2))
    g.setIndex(idx)
    g.computeVertexNormals()
    mesh(city, g, mat)
  }
  ribbon(
    park,
    (x) => bank(x, -1) - 65,
    (x) => bank(x, 1) + 65,
    0.84,
    5,
  )
  ribbon(
    water,
    (x) => bank(x, -1),
    (x) => bank(x, 1),
    0.98,
    3,
  )
  const halls = facades.near(3.8, 11, false, 'diagrid')
  const villas = facades.near(1.2, 2, false, 'balcony')
  const roofs = [0x483933, 0x633e2e, 0x263241, 0x605854].map((c) => alloy(c, 0.16, 0.64))
  const footpath = (x, side) => 12.8 + 4.1 * Math.sin(x * 0.095 + side) + Math.sin(x * 0.19)
  const cross = [-695, -521, -383, -217, -81, 65, 202, 357, 498, 655]
  const nearBridge = (x) => cross.some((c) => Math.abs(c - x) < 6)
  function tree(x, z, h) {
    const top = groves[Math.floor(rand() ** 1.35 * groves.length)]
    const tall = rand() < 0.16,
      w = h * (tall ? 0.39 : 0.72 + rand() * 0.38)
    b.block(top, x + antipode, 0.88 + h * 0.55, z, w, h, w, tall ? cone : crown, rand() * Math.PI)
  }
  for (const side of [-1, 1]) {
    const edge = (d) => (x) => bank(x, side) + side * d
    ribbon(wharf, edge(-0.47 * side), edge(0.47 * side), 1.12)
    ribbon(path, edge(1.9 - 0.91 * side), edge(1.9 + 0.91 * side), 1.02)
    ribbon(gold, edge(0.83 - 0.052 * side), edge(0.83 + 0.052 * side), 1.09)
    ribbon(
      path,
      (x) => bank(x, side) + footpath(x, side) * side - 0.48,
      (x) => bank(x, side) + footpath(x, side) * side + 0.48,
      0.935,
    )
    for (let x = -785; x < 785; x += 4) {
      if (nearBridge(x)) continue
      b.block(gold, x + antipode, 1.35, bank(x, side) + side * 1.86, 0.11, 0.61, 0.11)
      if (x % 3 !== 0) tree(x, bank(x, side) + side * (4.3 + rand()), 1.14 + rand() * 0.94)
    }
    // Intermittent tree stands leave open meadows around winding paths.
    for (let i = 0; i < (quality ? 6500 : 2100); i++) {
      const x = rand() * 1560 - 780,
        d = 4 + rand() * 54
      if (nearBridge(x) || Math.abs(d - footpath(x, side)) < 2) continue
      if (d > 20 && Math.abs(x) < 367) continue
      if (Math.sin(x * 0.18) + Math.sin(x * 0.067 + side + d * 0.231) < -0.29) continue
      tree(x, bank(x, side) + side * d, 1 + rand() ** 1.4 * 3.2)
    }
    // Join the woodland to mixed-use blocks, with quays and apartment
    // gardens extending into the linear park on the outside of the bends.
    for (let x = -777; x < 777; x += 12) {
      const row = Math.abs(x) > 365 ? Math.floor(1.7 + 1.6 * (1 + Math.sin(x * 0.032 + side))) : 1
      for (let i = 0; i < row; i++) {
        const u = x + rand() * 2,
          z = bank(u, side) + side * (65 - i * 12)
        const w = 4 + rand() * 4,
          d = 4 + rand() * 5
        const h = 2 + rand() ** 1.8 * (row > 1 ? 32 : 13)
        b.block(facades[i % 3], u + antipode, h / 2 + 0.71, z, w, h, d)
        b.block(wharf, u + antipode, h + 0.91, z, w + 0.22, 0.53, d + 0.22)
        b.block(steel, u + antipode, h + 1.68, z, 0.45 * w, 1.06, 0.6 * d)
        if (i === 0) b.block(window, u + antipode, h + 1.27, z - 0.38 * d, 0.56 * w, 0.09, 0.11)
      }
    }
    // Villas face shared gardens, with private terraces, roofs and pools.
    for (let i = -57; i < 58; i++) {
      const x = i * 6.4 + side * 1.1
      if (nearBridge(x) || (side < 0 && x > -171 && x < 134) || (side > 0 && x > 141 && x < 273)) continue
      for (let j = 0; j < 4; j++) {
        if (rand() < 0.12 || (j === 3 && Math.cos(x * 0.091) > 0.21)) continue
        const s = antipode + x,
          z = bank(x, side) + side * (24 + j * 9.2 + rand() * 1.44)
        const h = 0.65 + rand() * 0.61,
          w = 2.6 + rand() * 1.05
        b.block(path, s, 0.96, z, 4.6, 0.18, 4.3)
        b.block(villas, s, 1 + h / 2, z, w, h, 2.4)
        b.block(roofs[Math.floor(rand() * 4)], s, 1.18 + h, z, w + 0.52, 0.55, 2.94, gable)
        b.block(gold, s - 0.71, h + 1.01, z + side * 1.24, 0.7, 0.09, 0.08)
        b.block(pearl, s + 1.1, 1.39, z + side * 1.48, 1.4, 0.82, 1.46)
        if (rand() > 0.31) b.block(pools, s - 0.89, 1.05, z + side * 2.42, 1.44, 0.08, 0.73)
        tree(x - 2.36, z + rand() * 3, 1.26 + rand())
        b.block(
          graphite,
          s,
          0.95,
          z - side * 3.64,
          6.45,
          0.09,
          1.3,
          cube,
          -Math.atan((bank(x + 2, side) - bank(x - 2, side)) / 4),
        )
      }
    }
  }
  // Moored ferries, their fenders and finger piers follow the bank tangent.
  for (let x = -528; x < 530; x += 17) {
    if (nearBridge(x) || rand() < 0.38) continue
    const side = rand() > 0.5 ? 1 : -1
    const z = bank(x, side) - side * 2.46
    b.block(graphite, antipode + x, 1.1, z, 0.65, 0.22, 5.7)
    for (const u of [-1.18, 1.18]) {
      const s = antipode + x + u
      b.block(pearl, s, 1.19, z - side * 0.9, 0.87, 0.45, 3.87, oct)
      b.block(steel, s, 1.53, z - side * 1.25, 0.73, 0.36, 2.38)
      b.block(gold, s, 1.69, z - side * 0.73, 0.46, 0.14, 0.12)
    }
  }
  // Science campus with courtyards, planted stepped roofs and glass winter gardens.
  for (const [x, side] of [
    [-142, -1],
    [-109, -1],
    [-43, -1],
    [-9, -1],
    [26, -1],
    [106, -1],
    [169, 1],
    [230, 1],
  ]) {
    const z = bank(x, side) + side * 39,
      s = x + antipode
    for (const sign of [-1, 1]) {
      const height = 3.3 + rand() * 3.1
      for (let i = 0; i < 3; i++) {
        const y = (height * (i + 0.5)) / 3
        b.block(halls, s + sign * 7, 1 + y, z, 7.6 - i, height / 3, 20 - i * 3.6)
        b.block(
          i === 2 ? lawn : pearl,
          s + sign * 7,
          1.05 + y + height / 6,
          z,
          8.2 - i,
          0.34,
          20.56 - i * 3.6,
        )
      }
      b.block(halls, s, 2.3, z + sign * 9, 12, 2.6, 3.1)
      b.block(pearl, s, 3.73, z + sign * 9, 12, 0.2, 3.5)
    }
    b.block(pools, s, 0.95, z, 4.56, 0.2, 11.8)
    for (let j = 0; j < 12; j++) tree(x + (j % 2 ? 3 : -3), z - 5 + 2 * Math.floor(j / 2), 1.74)
  }
  const dome = alloy(0x458687, 0.42, 0.3, { emissive: 0x629693, emissiveIntensity: 0.41 })
  for (const [x, side, d] of [
    [-69, -1, 21],
    [47, -1, 19],
    [81, -1, 14],
    [191, 1, 22],
    [253, 1, 15],
  ]) {
    const z = bank(x, side) + side * 42,
      s = antipode + x
    b.block(pearl, s, 1.43, z, d + 1, 1.31, d + 1, round)
    b.block(dome, s, 2, z, d, d * 0.78, d, conservatory)
    for (let j = 0; j < 9; j++) {
      const a = (j * Math.PI) / 9
      const arch = (k) => {
        const v = Math.cos((k * Math.PI) / 16) * d * 0.51
        return point(x, 2 + Math.sin((k * Math.PI) / 16) * d * 0.4, z).add(
          new T.Vector3(
            v * Math.cos(a) * Math.cos(s / R),
            v * Math.cos(a) * Math.sin(s / R),
            v * Math.sin(a),
          ),
        )
      }
      for (let k = 0; k < 16; k++) b.beam(j % 4 ? pearl : gold, arch(k), arch(k + 1), 0.14)
    }
  }
  // Cable-stayed crossings with a slightly arched roadway.
  for (const x of cross) {
    const w = halfWidth(x) + 8,
      z = river(x)
    const arch = (k, u = 0, h = 0) => point(x + u, 2 + h + 3.2 * (1 - k * k), z + k * w)
    for (const sign of [-1, 1]) {
      // Extend the approach from the bridge deck to the promenade.
      b.beam(graphite, arch(sign), point(x, 1.23, z + sign * (w + 9)), 4, 0.63)
    }
    for (let j = -18; j < 18; j++) {
      const t = j / 18,
        v = (j + 1) / 18
      b.beam(graphite, arch(t), arch(v), 4.0, 0.65)
      if (j % 3 === 0) b.beam(gold, arch(t, 0, 0.47), arch(v, 0, 0.47), 0.14)
      for (const sign of [-1, 1]) b.beam(window, arch(t, sign * 1.91, 0.4), arch(v, sign * 1.91, 0.4), 0.112)
    }
    for (const sign of [-1, 1]) {
      const peak = arch(sign * 0.61, 0, 15.6)
      for (const edge of [-2.1, 2.1]) {
        b.beam(pearl, arch(sign * 0.61, edge, -3.1), peak, 0.61)
        for (let k = 1; k < 8; k++) b.beam(pearl, peak, arch((sign * k) / 8, edge), 0.066)
      }
      b.block(gold, x + antipode, 19.8, z + sign * w * 0.61, 0.27, 0.39, 0.26)
    }
  }
}

// The major towers are modelled in each site's tangent frame. The width
// of the upper storeys is independent of the converging radial streets.
const taper = new T.CylinderGeometry(0.16, 0.5, 1, 9)
const flare = new T.CylinderGeometry(0.5, 0.31, 1, 24)
const disc = new T.CylinderGeometry(0.5, 0.48, 1, 24)
const beacons = light(0xff3515, 3)
const steel = alloy(0x71818e, 0.57, 0.39)
const groups = [
  // x, axial location, width, height, form
  [-422, -122, 23, 134, 2],
  [-365, 7, 21, 144, 0],
  [-303, -63, 22, 125, 4],
  [-269, 94, 18, 106, 1],
  [-219, 3, 26, 207, 2],
  [-175, 29, 29, 239, 3],
  [-114, 49, 18, 147, 1],
  [-67, -44, 18, 101, 4],
  [-33, 115, 18, 97, 0],
  [7, 56, 17, 73, 2],
  [57, 74, 21, 180, 4],
  [92, -45, 19, 109, 2],
  [133, 68, 35, 222, 0],
  [195, 116, 24, 148, 2],
  [238, 2, 24, 199, 3],
  [276, -87, 23, 128, 2],
  [320, 54, 22, 155, 1],
  [401, -84, 25, 135, 0],
]
export const landmarkSite = (s, z) =>
  groups.some(([p, q, w]) => Math.abs(opposite(s) - p) < w * 0.69 + 6 && Math.abs(q - z) < w * 0.66 + 8)
export function skyline(b, facades, maps) {
  const roof = alloy(0x656d77, 0.25, 0.68, { map: tile(maps.panels, 4, 2) })
  for (const [x, z, w, h, form] of groups) {
    const s = x + antipode,
      angle = s / R
    const point = (u, y, v = 0) =>
      floor(s, y, z + v).add(new T.Vector3(u * Math.cos(angle), u * Math.sin(angle), 0))
    const piece = (m, y, width, height, d, geo = cube, off = 0, yaw = 0) =>
      b.add(m, point(off, y), width, height, d, angle, geo, yaw)
    const glass = facades.near(18, 10, false, 'diagrid')
    const residential = facades.near(11, 10, false, 'balcony')
    const dark = facades.near(28, 11, true)
    const spine = (a, c, r, mat = pearl) => b.beam(mat, a, c, r, r, pin)
    piece(steel, 3, w * 1.35, 6, w * 1.08, oct)
    if (form === 0) {
      // A hotel made of two parallel shafts and an inhabited skybridge.
      for (const sign of [-1, 1]) {
        const offset = w * 0.34 * sign
        for (let i = 0; i < 10; i++) {
          piece(
            i % 4 === 3 ? glass : facades[3],
            ((i + 0.5) * h) / 10,
            w * 0.33,
            h / 10,
            w * 0.52,
            cube,
            offset,
          )
          piece(pearl, (i * h) / 10, w * 0.36, 1.36, w * 0.55, cube, offset)
        }
        for (const v of [-1, 1])
          spine(point(offset * 1.45, 0, v * w * 0.27), point(offset * 1.45, h, v * w * 0.27), 0.75)
      }
      for (const sign of [-1, 1])
        for (let k = 0; k < 15; k++) {
          const rise = (k + 0.5) / 15
          const x0 = sign * w * 0.34,
            dx = w * 0.16 * (k % 2 ? 1 : -1)
          spine(
            point(x0 + dx, (rise - 1 / 30) * h, w * 0.266),
            point(x0 - dx, (rise + 1 / 30) * h, w * 0.266),
            0.4,
            steel,
          )
        }
      for (const ratio of [0.32, 0.77, 0.985]) {
        const y = h * ratio
        piece(glass, y, w * 1.14, h * 0.049, w * 0.58)
        piece(roof, y + h * 0.026, w * 1.19, 1.1, w * 0.61)
        piece(gold, y - h * 0.026, w * 1.17, 0.42, w * 0.6)
      }
    } else if (form === 1) {
      // Alternating winter gardens and residential discs.
      piece(dark, h * 0.5, w * 0.53, h, w * 0.53, round)
      for (let i = 0; i < 11; i++) {
        const d = w * (0.97 + 0.18 * Math.sin(i * 0.93)),
          y = ((i + 0.5) * h) / 11
        piece(residential, y, d, h / 14, d, flare)
        piece(pearl, y + h / 28, d * 1.035, 0.89, d * 1.035, disc)
        piece(lawn, y + h / 28 + 0.59, d, 0.33, d, disc)
        for (let k = 0; k < 12; k++) {
          const a = (tau * k) / 12,
            radius = d * 0.413
          const leaf = point(Math.cos(a) * radius, y + h / 28 + 1.09, Math.sin(a) * radius)
          b.add(groves[(i + k) % 5], leaf, d * 0.16, 1.78, d * 0.15, angle, crown, a)
        }
        if (i % 3 === 1) piece(gold, y + h / 28 - 0.72, d * 1.011, 0.29, d * 1.011, disc)
      }
      piece(roof, h, w * 0.97, 1.7, w * 0.97, round)
    } else if (form === 2) {
      // Offset terraces stepping away from the waterfront.
      for (let i = 0; i < 8; i++) {
        const y = ((i + 0.5) * h) / 8,
          d = w * (1.21 - i * 0.104),
          offset = w * i * 0.067
        piece(i % 2 ? glass : facades[4], y, d, h / 8, d * 0.87, cube, offset)
        piece(pearl, y + h / 16, d + 0.6, 0.9, d * 0.87 + 0.8, cube, offset)
        piece(lawn, y + h / 16 + 0.57, d, 0.36, d * 0.87, cube, offset)
      }
    } else if (form === 3) {
      // A bundled helicoid with continuous structural ribs on the outside.
      const rad = (t) => w * (0.49 - 0.23 * t + 0.08 * Math.sin(t * 2 * Math.PI))
      for (let i = 0; i < 36; i++) {
        const t = i / 36,
          d = rad(t) * 1.86
        piece(glass, (h * (i + 0.5)) / 36, d, h / 36 + 0.21, d, oct, 0, t * 1.97)
        piece(
          i % 9 === 0 ? gold : steel,
          h * t,
          d * 1.07,
          i % 9 === 0 ? 0.45 : 0.24,
          d * 1.07,
          oct,
          0,
          t * 1.97,
        )
        for (let k = 0; k < 9; k++) {
          const p = (r) =>
            point(
              rad(r) * Math.cos((k * tau) / 9 + r * 1.97),
              h * r,
              rad(r) * Math.sin((k * tau) / 9 + r * 1.97),
            )
          spine(p(t), p((i + 1) / 36), 0.59, k % 4 === 2 ? gold : pearl)
        }
      }
      piece(steel, h * 1.025, w * 0.51, h * 0.05, w * 0.51, taper)
    } else {
      piece(dark, h / 2, w, h, w, taper)
      for (let i = 0; i < 6; i++) {
        const t = 0.22 + i * 0.132,
          d = w * (1.23 - 0.67 * t)
        piece(steel, t * h, d, 2, d, round)
        piece(gold, t * h + 1.18, d * 0.97, 0.43, d * 0.97, round)
      }
      piece(glass, h * 0.84, w * 0.86, 9.4, w * 0.86, flare)
      piece(pearl, h * 0.84 + 4.7, w * 0.9, 1, w * 0.9, disc)
    }
    if (form === 0 || form === 1) {
      const base = form === 0 ? h * 1.011 + 0.61 : h + 0.85
      for (const side of [-1, 1]) {
        const offset = w * 0.253 * side
        piece(steel, base + 0.78, w * 0.212, 1.56, w * 0.36, cube, offset)
        for (let i = 0; i < 6; i++) {
          piece(graphite, base + 1.69, w * 0.025, 0.38, w * 0.29, cube, offset + w * (i - 2.5) * 0.033)
        }
        spine(point(offset, base + 1.56), point(offset, base + 8), 0.22, steel)
        piece(beacons, base + 8, 0.36, 0.36, 0.36, pin, offset)
      }
    }
    const height = form === 3 ? h * 1.05 : h
    if (form === 3 || form === 4) {
      piece(steel, height + 8, 0.64, 16, 0.64, pin)
      piece(beacons, height + 16, 0.6, 0.52, 0.6, pin)
    }
  }
}
