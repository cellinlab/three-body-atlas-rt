import { launch } from './ferries.js'
import * as T from 'three/webgpu'
import { V, rng, floor, R, alloy, light, cube, ball, pin, oct, mesh } from './kit.js'
import { bank, antipode } from './channel.js'
import { tile } from './materials.js'

// x follows the arc of the cylinder. u measures the setback from the water
// along the axis. h is the height above the inside of the pressure hull.
export const quay = (x, u, h = 1.13) => floor(antipode + x, h, bank(x, -1) - u)
export const slope = (x) => bank(x + 0.5, -1) - bank(x - 0.5, -1)
export const shops = [
  17.1, 14.5, 11.9, 9.3, 6.7, 4.1, 1.5, -1.1, -3.7, -6.3, -8.9, -11.5, -14.1, -16.7, -19.3, -21.9, -24.5,
  -27.1, -29.7, -32.3, -34.9, -37.5, -40.1,
]
export const tables = [
  11.7, 10.8, 9.83, 7.6, 6.56, 5.93, 5.2, 4.48, 3.76, 2.82, 1.55, 0.72, -1.8, -5.5, -7, -13,
]
const dark = alloy(0x18252a, 0.51, 0.29),
  steel = alloy(0x788183, 0.7, 0.24),
  wood = alloy(0x875037, 0.12, 0.59, { emissive: 0x29160d }),
  stone = alloy(0x8f8272, 0.13, 0.55)
const brass = alloy(0xae7846, 0.62, 0.34),
  cream = alloy(0xe5cf9d, 0.15, 0.54),
  teal = alloy(0x0c4745, 0.21, 0.46),
  brick = alloy(0x7b3221, 0.22, 0.55)
const sun = light(0xffbf79, 2.94),
  bulb = light(0xffdc9e, 4.1),
  cold = light(0xa4ecff, 2.1)
const rim = new T.CylinderGeometry(0.5, 0.5, 1, 18)
const shade = new T.CylinderGeometry(0.078, 0.5, 1, 12)
const globe = new T.SphereGeometry(0.5, 12, 8)

const seat = alloy(0x70432b, 0.25, 0.32)
export function market(city, b, maps, facades) {
  const random = rng(841)
  const box = (m, x, u, h, w, d, y, g = cube, yaw = 0) =>
    b.add(m, quay(x, u, h), w, y, d, (antipode + x) / R, g, -Math.atan(slope(x)) + yaw)
  const rail = (m, a, c, w, d = w) => b.beam(m, quay(...a), quay(...c), w, d)
  const foliage = alloy(0xafbe9f, 0.01, 0.9, {
    map: maps.foliage,
    emissiveMap: maps.foliage,
    emissive: 0x68623c,
    emissiveIntensity: 0.5,
    alphaTest: 0.415,
    side: T.DoubleSide,
  })
  const leafy = new T.PlaneGeometry()
  function plant(x, u, ht, y) {
    box(wood, x, u, y + ht * 0.22, 0.032, 0.032, ht * 0.44, oct)
    for (let k = 0; k < 3; k++)
      box(foliage, x, u, y + ht * 0.491, ht * 0.96, 1, ht, leafy, (k * Math.PI) / 3 + x)
  }
  for (const x of [-24, -16, -12, -9.2, -4.6, -2.4, 0.13, 3.34, 8.72, 12.55, 15.21, 20.4]) {
    box(dark, x, 3.68, 1.204, 0.243, 0.268, 0.145)
    plant(x, 3.68, 0.58 + random() * 0.26, 1.273)
  }
  const paving = tile(maps.panels, 6, 96)
  const stonework = alloy(0x82725b, 0.29, 0.51, { map: paving, bumpMap: paving, bumpScale: 0.0018 })
  const street = tile(maps.street ?? maps.panels, 3, 92)
  const road = alloy(0x75828b, 0.27, 0.276, { map: street, bumpMap: street, bumpScale: 0.0015 })
  // Continuous strips follow the bank. Transverse seams and kerbs are true geometry.
  function strip(m, u, v, h) {
    const p = [],
      tex = [],
      idx = []
    for (let j = 0; j <= 360; j++) {
      const x = j * 0.2 - 44
      for (const a of [u, v]) p.push(...quay(x, a, h).toArray())
      tex.push(0, j / 360, 1, j / 360)
      const i = j * 2
      if (i) idx.push(i - 2, i, i - 1, i - 1, i, i + 1)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(tex, 2))
    g.setIndex(idx)
    g.computeVertexNormals()
    mesh(city, g, m)
  }
  strip(stonework, 0.43, 2.07, 1.13)
  strip(road, 2.07, 3.22, 1.116)
  strip(stonework, 3.22, 7, 1.13)
  for (const u of [2.06, 3.24]) {
    strip(steel, u - 0.017, u + 0.017, 1.133)
    strip(cream, u + (u < 3 ? 0.07 : -0.08), u + (u < 3 ? 0.08 : -0.07), 1.117)
  }
  for (let i = -85; i < 53; i++) {
    const x = i * 0.5
    if (i % 2 === 0) box(cream, x, 2.65, 1.118, 0.32, 0.015, 0.002)
    for (const u of [2.04, 3.25]) {
      if (i % 4 === 0) {
        box(dark, x, u, 1.177, 0.015, 0.015, 0.094, rim)
        box(sun, x, u, 1.217, 0.016, 0.016, 0.011, rim)
      }
      if (i % 2 === 0) box(steel, x, u, 1.131, 0.096, 0.054, 0.004)
    }
    if (i % 5 === 0) {
      box(dark, x, 0.88, 1.438, 0.019, 0.019, 0.63, pin)
      box(brass, x, 0.88, 1.745, 0.071, 0.071, 0.024)
      box(bulb, x, 0.88, 1.71, 0.048, 0.048, 0.064, rim)
      box(brass, x, 0.88, 1.676, 0.058, 0.058, 0.012)
      box(dark, x, 1.06, 1.165, 0.54, 0.21, 0.074)
      box(wood, x, 1.06, 1.21, 0.57, 0.23, 0.021)
      for (let j = 0; j < 8; j++)
        box(
          foliage,
          x + random() * 0.34 - 0.17,
          0.99 + random() * 0.14,
          1.268,
          0.194,
          1,
          0.15 + random() * 0.14,
          leafy,
          random() * 3,
        )
      if ((i % 10 === 0 || i === 15 || i === 5) && x < 14) plant(x + 0.15, 1.05, 0.82 + random() * 0.46, 1.2)
    }
    if (i % 3 === 0) {
      box(wood, x, 1.38, 1.18, 0.24, 0.057, 0.011)
      box(wood, x, 1.348, 1.21, 0.24, 0.009, 0.07)
      for (const q of [-1, 1]) box(steel, x + q * 0.066, 1.38, 1.155, 0.013, 0.045, 0.05)
    }
  }
  for (const x of [13.65, 2.37, -3.1, -10.6, -18.7]) {
    for (let i = 0; i < 9; i++) box(cream, x, 2.188 + i * 0.116, 1.118, 0.4, 0.05, 0.002)
  }
  const cafeMap = tile(maps.cafe ?? maps.lobby, 0.544, 1)
  const interiors = [cafeMap, maps.lobby, maps.bus ?? maps.lobby].map((map, i) =>
    alloy(0x9a856e, 0.22, 0.28, {
      map,
      emissiveMap: map,
      emissive: i === 1 ? 0xbad4ef : 0xffe0ae,
      emissiveIntensity: i === 0 ? 1.88 : 1.16,
    }),
  )
  const stoneFacade = alloy(0x717982, 0.35, 0.47, { map: tile(maps.panels, 2, 3) })
  for (const [i, x] of shops.entries()) {
    const m = [teal, brick, dark, brass, brick, teal, steel][i % 7]
    const coffee = [3, 4, 5, 9, 13, 18].includes(i)
    const lit = coffee ? sun : i % 3 ? bulb : cold
    const h = 1.2 + random() ** 1.5 * 5.1
    const facade = facades.near(h, 3.1, false, i % 3 ? 'balcony' : 'diagrid')
    const w = 3.16
    box(stoneFacade, x, 6.52, 1.435, w, 2.84, 0.66)
    box(facade, x, 6.52, 1.765 + h / 2, w, 2.84, h)
    box(dark, x, 6.52, 1.81 + h, w + 0.08, 2.95, 0.115)
    box(steel, x, 6.5, 1.945 + h, 1.71, 1.36, 0.24)
    for (let k = 0; k < h * 2.4; k++) {
      box(i % 2 ? cream : dark, x, 4.696, 1.765 + k * 0.412, w, 0.28, 0.044)
      if (k % 3 === 0) box(lit, x, 4.51, 1.757 + k * 0.412, w, 0.014, 0.008)
    }
    for (let j = -1; j <= 1; j++) {
      const a = x + j * 0.817
      box(coffee && j === 0 ? interiors[0] : interiors[(i % 2) + 1], a, 4.686, 1.36, 0.985, 0.086, 0.435)
      box(dark, a, 4.616, 1.153, 1.01, 0.067, 0.047)
      box(brass, a, 4.624, 1.498, 1.008, 0.019, 0.01)
      for (const sign of [-1, 1]) box(m, a + 0.398 * sign, 4.61, 1.417, 0.039, 0.145, 0.57)
      box(m, a, 4.37, 1.585, 1.03, 0.53, 0.046)
      if (i % 3 === 1)
        for (let k = 0; k < 9; k++)
          box(k % 2 ? cream : brick, a + (k - 4) * 0.09, 4.084, 1.531, 0.114, 0.032, 0.105)
      if (i % 3 === 2)
        for (const sign of [-1, 1]) box(wood, a + sign * 0.379, 4.19, 1.347, 0.04, 0.072, 0.425)
      if (j === 1 && i % 2 === 0) {
        box(dark, a, 4.29, 1.209, 0.64, 0.243, 0.116)
        for (let k = 0; k < 7; k++) plant(a + (k - 3) * 0.067, 4.29, 0.157 + random() * 0.153, 1.264)
      }
      box(lit, a, 4.08, 1.554, 0.966, 0.009, 0.013)
      for (let k = -2; k <= 2; k += (i % 2) + 1) {
        const u = a + k * 0.149
        box(steel, u, 4.225, 1.525, 0.003, 0.003, 0.09, pin)
        box(bulb, u, 4.225, 1.471, 0.038, 0.038, 0.042, globe)
      }
    }
    box(m, x, 4.6, 1.664, w, 0.18, 0.143)
    for (let k = -8; k <= 8; k++)
      box(k % 3 === 0 ? brass : dark, x + k * 0.141, 4.45, 1.664, 0.026, 0.037, 0.14)
    if (coffee && i !== 4) {
      // Projecting porcelain-cup signs face along the street.
      const a = x + 0.95
      box(dark, a, 4.03, 1.64, 0.024, 0.88, 0.023)
      box(teal, a, 3.73, 1.503, 0.046, 0.257, 0.259)
      for (const d of [-0.028, 0.028]) {
        const icon = (m, z, h, w, y) => box(m, a + d, 3.73 + z, h, 0.011, w, y)
        icon(bulb, 0, 1.468, 0.103, 0.063)
        icon(sun, 0, 1.419, 0.153, 0.009)
        icon(bulb, -0.066, 1.476, 0.034, 0.027)
        for (const z of [-0.029, 0, 0.029]) icon(bulb, z, 1.539, 0.008, 0.042)
      }
    }
  }
  for (const [i, x] of tables.entries()) {
    const u = 3.77
    box(dark, x, u, 1.17, 0.015, 0.015, 0.079, rim)
    box(wood, x, u, 1.209, 0.104, 0.104, 0.009, rim)
    for (const sign of [-1, 1]) {
      box(cream, x + 0.022 * sign, u, 1.226, 0.012, 0.012, 0.025, rim)
      box(seat, x + sign * 0.078, u, 1.18, 0.057, 0.054, 0.008)
      box(seat, x + sign * 0.099, u, 1.206, 0.007, 0.057, 0.052)
      for (const j of [-1, 1]) box(dark, x + sign * 0.078, u + j * 0.023, 1.154, 0.034, 0.005, 0.047)
    }
    box(bulb, x, u + 0.027, 1.229, 0.014, 0.014, 0.03, rim)
    if (i === 2 || i === 5 || i === 7 || i === 9 || i === 12) {
      const bulbLight = new T.PointLight(0xffc47c, 0.192, 1.37, 2)
      bulbLight.position.copy(quay(x, 3.659, 1.44))
      city.add(bulbLight)
    }
    if (i % 3 === 0) {
      box(brass, x, u, 1.278, 0.007, 0.007, 0.294, pin)
      box(i % 2 ? teal : brick, x, u, 1.436, 0.411, 0.41, 0.094, shade)
      box(sun, x, u, 1.381, 0.084, 0.084, 0.021, rim)
    }
  }
  // Pontoon, ferry canopy and low landing lights.
  stripDock()
  function stripDock() {
    for (let j = 0; j < 70; j++) {
      const x = 16 + j * 0.098
      box(j % 7 ? wood : brass, x, -1.09, 1.099, 0.122, 2.61, 0.077)
      if (j % 5) continue
      box(dark, x, -2.6, 1.1, 0.085, 0.085, 0.235, rim)
      box(sun, x, -2.6, 1.215, 0.087, 0.087, 0.016, rim)
      if (j % 10 === 0) {
        box(steel, x, -0.24, 1.32, 0.036, 0.037, 0.422)
        box(steel, x, -1.8, 1.32, 0.036, 0.037, 0.422)
      }
    }
    for (let i = 0; i < 6; i++) {
      const x = 16.51 + i * 0.98
      box(steel, x, -0.984, 1.546, 1.241, 1.822, 0.062)
      for (let k = -3; k <= 3; k++) box(dark, x + k * 0.13, -0.984, 1.59, 0.127, 1.64, 0.041)
      box(steel, x, -1.061, 1.622, 1.22, 0.021, 0.028)
      box(sun, x, -2.1, 1.57, 1.232, 0.017, 0.018)
      if (i % 2 === 0) {
        const pool = new T.PointLight(0xffd5a2, 0.12, 1.6, 2)
        pool.position.copy(quay(x, -1.598, 1.48))
        city.add(pool)
      }
      box(cold, x, -2.097, 1.536, 1.23, 0.027, 0.019)
      for (const u of [-1.73, -0.34]) box(sun, x, u, 1.507, 0.946, 0.04, 0.018)
    }
    for (const x of [17, 19, 21]) {
      box(dark, x, -1.09, 1.187, 0.8, 0.071, 0.064)
      box(cream, x, -1.09, 1.228, 0.81, 0.077, 0.016)
      rail(steel, [x, -2.24, 1.131], [x, -3.7, 1.033], 0.42, 0.056)
    }
    for (const x of [18.4, 21.5]) {
      const ferry = launch(x > 20 ? 0x174464 : 0xad471d, maps)
      ferry.scale.setScalar(0.49)
      ferry.position.copy(quay(x, -3.49, 0.988))
      const along = quay(x + 0.2, -3.49)
        .sub(quay(x - 0.2, -3.49))
        .normalize()
      const up = V(-ferry.position.x, -ferry.position.y, 0).normalize()
      const right = up.clone().cross(along).normalize()
      ferry.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(right, up, along))
      city.add(ferry)
      for (const sign of [-1, 1]) {
        rail(dark, [x + sign * 0.53, -3.27, 1.07], [x + sign * 0.66, -2.48, 1.133], 0.012)
        box(dark, x + sign * 0.66, -2.46, 1.168, 0.069, 0.075, 0.092, rim)
      }
    }
  }
}
