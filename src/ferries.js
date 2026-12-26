import * as T from 'three/webgpu'
import { Batch, V, mesh, alloy, light, rng, texture, pin, cube, R } from './kit.js'
import { channel, halfWidth } from './channel.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// x at 45.5 s, signed speed along the deck, lane as a fraction of local
// half-width, vessel scale, paint. Opposing lanes leave the middle clear.
export const routes = [
  [95, -1.26, 0.28, 1.16, 0xb54a23],
  [74, 1.08, -0.31, 0.83, 0x20425e],
  [43, -1.13, -0.49, 1.03, 0x23626a],
  [27, 1.45, 0.22, 1.31, 0x993720],
  [-16, 0.96, -0.3, 0.94, 0x283946],
  [-130, -1.37, 0.24, 1.25, 0x31455a],
  [180, 1.21, 0.38, 0.87, 0x823e17],
  [335, -0.92, -0.32, 1.23, 0x215262],
]
export function sailing(route, t) {
  const [at, speed, lane] = route
  const x = at + speed * (t - 45.5)
  return { x, offset: lane * halfWidth(x) }
}
const steel = alloy(0x5f737d, 0.69, 0.31)
const ivory = alloy(0xd7d6c2, 0.37, 0.31, { emissive: 0x444239, emissiveIntensity: 0.38 })
const rubber = alloy(0x162329, 0.22, 0.61)
const glass = alloy(0x143448, 0.61, 0.15, { emissive: 0x213545, emissiveIntensity: 0.62 })
const lantern = light(0xffc47d, 2.6),
  nav = light(0xefffff, 4)
const red = light(0xff260a, 5),
  green = light(0x4bf7ba, 3.2)
const fairing = new RoundedBoxGeometry(1, 1, 1, 3, 0.118)

function hull(group, paint) {
  const shell = new T.BufferGeometry(),
    p = [],
    faces = [],
    uv = []
  const sections = [
    [-1.94, 0.38, 0.16],
    [-1.72, 0.51, 0.17],
    [-1, 0.54, 0.19],
    [0.8, 0.54, 0.215],
    [1.3, 0.46, 0.24],
    [1.81, 0.28, 0.3],
    [2.12, 0.019, 0.34],
  ]
  for (const [z, r, h] of sections) {
    const base = p.length / 3
    for (const [x, y] of [
      [-r, h],
      [-r * 0.94, 0.044],
      [-r * 0.7, -0.105],
      [r * 0.7, -0.105],
      [r * 0.94, 0.044],
      [r, h],
      [-r, h],
    ]) {
      const i = p.length / 3
      p.push(x, y, z)
      uv.push(x + 0.5, z / 4 + 0.5)
      if (base && i > base) faces.push(i - 8, i - 7, i, i - 8, i, i - 1)
    }
  }
  shell.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  shell.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  shell.setIndex(faces)
  shell.computeVertexNormals()
  mesh(group, shell, alloy(paint, 0.44, 0.3, { side: T.DoubleSide }))
}
export function launch(color, maps) {
  const g = new T.Group(),
    b = new Batch()
  hull(g, color)
  const salon = alloy(0x8994a3, 0.42, 0.29, {
    map: maps.bus,
    emissiveMap: maps.bus,
    emissive: 0xffce8a,
    emissiveIntensity: 0.95,
  })
  const box = (mat, x, y, z, w, h, d, geo = cube) => b.add(mat, V(x, y, z), w, h, d, 0, geo)
  box(rubber, 0, 0.123, -0.283, 1.071, 0.082, 3.35, fairing)
  box(ivory, 0, 0.221, -0.24, 1.06, 0.145, 3.13, fairing)
  box(salon, 0, 0.411, -0.223, 0.936, 0.29, 2.75, fairing)
  box(glass, 0, 0.403, 1.183, 0.88, 0.26, 0.147, fairing)
  box(steel, 0, 0.566, -0.17, 1.08, 0.051, 3.02, fairing)
  box(ivory, 0, 0.614, -0.28, 1.036, 0.065, 2.88, fairing)
  box(glass, 0, 0.651, -0.43, 0.66, 0.06, 1.86, fairing)
  box(ivory, 0, 0.699, 0.79, 0.36, 0.16, 0.36, fairing)
  box(steel, 0, 0.882, 0.8, 0.017, 0.35, 0.017, pin)
  box(nav, 0, 1.054, 0.8, 0.033, 0.045, 0.033)
  box(rubber, 0, 0.051, -1.911, 0.89, 0.179, 0.094, fairing)
  for (const side of [-1, 1]) {
    box(lantern, 0.471 * side, 0.539, -0.19, 0.026, 0.019, 2.74)
    box(side < 0 ? green : red, side * 0.49, 0.63, 1.04, 0.11, 0.082, 0.09)
    box(red, side * 0.34, 0.265, -1.845, 0.17, 0.043, 0.079)
    box(nav, side * 0.326, 0.298, 1.49, 0.18, 0.058, 0.04)
    box(steel, side * 0.496, 0.312, -0.19, 0.023, 0.021, 2.96)
    for (let i = 0; i < 12; i++) {
      const z = -1.56 + i * 0.242
      box(ivory, side * 0.47, 0.43, z, 0.019, 0.27, 0.026)
      if (i % 3 === 0) box(rubber, 0.534 * side, 0.147, z, 0.064, 0.23, 0.064, pin)
    }
  }
  b.finish(g)
  return g
}
function lace() {
  const random = rng(845)
  const swash = texture(256, 512, (u, v) => {
    const t = v / 511,
      s = (2 * u) / 255 - 1
    const x = Math.abs(
      s + 0.043 * Math.sin(v * 0.172) + 0.042 * Math.cos(v * 0.081) + 0.07 * (random() - 0.5),
    )
    const bands = Math.exp(-((x - 0.79) ** 2) * 124) + 0.35 * Math.exp(-((x - 0.63) ** 2) * 220)
    const bubbles = Math.exp(-x * x * 5) * (1 - t) ** 3
    const white = Math.min(
      1,
      (bands * 0.83 + bubbles * 1.5) * (1 - t) ** 1.18 * (0.16 + random() ** 2 * 1.15),
    )
    return [175, 220, 229, white * 242]
  })
  swash.wrapS = swash.wrapT = T.ClampToEdgeWrapping
  return light(0xd5edff, 1.16, { map: swash, transparent: true, depthWrite: false, side: T.DoubleSide })
}
export function service(city, maps) {
  const foam = lace()
  const vessels = routes.map((route) => {
    const body = launch(route[4], maps)
    body.scale.setScalar(route[3])
    const ribbon = new T.PlaneGeometry(1, 1, 1, 40)
    const froth = mesh(city, ribbon, foam)
    froth.userData.threeRTEffect = true
    froth.frustumCulled = false
    city.add(body)
    return { body, ribbon, route }
  })
  const basis = new T.Matrix4()
  return (t) => {
    for (const { body, ribbon, route } of vessels) {
      const { x, offset } = sailing(route, t)
      const dir = Math.sign(route[1])
      const up = V(Math.sin(x / R), -Math.cos(x / R), 0)
      const axis = channel(x + dir * 0.5, offset)
        .sub(channel(x - dir * 0.5, offset))
        .normalize()
      const side = up.clone().cross(axis).normalize()
      body.position.copy(channel(x, offset, 0.012 + 0.016 * Math.sin(x * 2.14)))
      body.quaternion.setFromRotationMatrix(basis.makeBasis(side, up, axis))
      body.rotateZ(Math.sin(x * 1.5) * 0.019)
      body.rotateX(-0.015 + 0.009 * Math.sin(x * 2.3))
      const p = ribbon.attributes.position
      for (let j = 0; j <= 40; j++) {
        const f = j / 40,
          behind = f * 11.4 + 1.16
        const sx = x - dir * behind * route[3]
        const center = channel(sx, halfWidth(sx) * route[2], 0.027 + 0.011 * Math.cos(j * 1.2 - t * 7))
        for (let k = 0; k <= 1; k++) {
          const q = center
            .clone()
            .addScaledVector(side, (2 * k - 1) * route[3] * (0.61 + 2.13 * f + 0.055 * Math.sin(t * 4.3 + j)))
          p.setXYZ((40 - j) * 2 + k, q.x, q.y, q.z)
        }
      }
      p.needsUpdate = true
    }
  }
}
