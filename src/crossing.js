import * as T from 'three/webgpu'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { V, floor, rng, R, alloy, cube, pin, light } from './kit.js'
import { river, halfWidth, archHeight, antipode } from './channel.js'
import { quay } from './market.js'
const mod = T.MathUtils.euclideanModulo
export const span = halfWidth(65) + 8
export function crossing(u, z) {
  const k = Math.abs(z) / span
  const height =
    k <= 1 ? archHeight(65, k) : T.MathUtils.lerp(archHeight(65, 1), 1.23, (Math.abs(z) - span) / 9)
  return floor(antipode + 65 + u, height + 0.367, river(65) + z)
}
export function timetable() {
  const r = rng(4381),
    fleet = []
  for (const direction of [-1, 1])
    for (let j = 0; j < 2; j++) {
      for (let i = 0; i < 19; i++) {
        const x = direction * (0.64 + j * 1.58),
          speed = direction * (1.76 - 0.31 * j)
        fleet.push({
          x,
          offset: (2 * (span + 6) * (i + r() * 0.54)) / 19,
          speed,
          bus: j === 1 && i % 3 === 1,
        })
      }
    }
  for (const [offset, speed] of [
    [-35, 0.94],
    [-20, 0.94],
    [-6, 0.94],
    [1, 0.94],
    [7.3, 0.94],
    [14.5, 0.94],
    [-37, -0.78],
    [-21, -0.78],
    [-7, -0.78],
    [2, -0.78],
    [23, -0.78],
  ]) {
    fleet.push({ x: speed > 0 ? 2.36 : 2.953, offset, speed, street: true })
  }
  return fleet
}
export function driving(route, t) {
  const { speed, offset, x, street } = route
  const z = street
    ? mod(offset + 41 + speed * (t - 60), 66) - 41
    : mod(offset + speed * (t - 43), 2 * (span + 6)) - span - 6
  const track = street ? (a) => quay(a, x, 1.12) : (a) => crossing(x, a)
  const pos = track(z),
    dir = track(z + Math.sign(speed) * 0.1)
      .sub(pos)
      .normalize()
  const side = V(-pos.x, -pos.y, 0).normalize().cross(dir).normalize()
  return { pos, dir, side, z }
}
export function crossingTraffic(parent) {
  const fleet = timetable(),
    mat = alloy(0xffffff, 0.49, 0.27),
    car = new RoundedBoxGeometry(1, 1, 1, 1, 0.225)
  const paint = [0xbf4721, 0xdfd7c7, 0x617384, 0x24465a, 0xe48624, 0x2a333b, 0xa5b1b3]
  const groups = [
    [car, mat, 2],
    [cube, mat, 5],
    [cube, light(0xffffff, 4), 8],
    [pin, mat, 8],
  ].map(([g, m, n]) => {
    const o = new T.InstancedMesh(g, m, n * fleet.length)
    o.frustumCulled = false
    o.castShadow = true
    o.instanceMatrix.setUsage(T.DynamicDrawUsage)
    parent.add(o)
    return o
  })
  const tmp = new T.Object3D(),
    basis = new T.Matrix4(),
    world = new T.Matrix4(),
    tint = new T.Color()
  function piece(id, c, x, y, z, w, h, l) {
    const m = groups[id]
    tmp.position.set(x, y, z)
    tmp.scale.set(w, h, l)
    tmp.rotation.z = id === 3 ? Math.PI / 2 : 0
    tmp.updateMatrix()
    m.setMatrixAt(m.count, world.multiplyMatrices(basis, tmp.matrix))
    m.setColorAt(m.count, tint.set(c))
    m.count++
  }
  return (t) => {
    groups.forEach((m) => (m.count = 0))
    fleet.forEach((route, i) => {
      const { pos, side, dir } = driving(route, t)
      basis.makeBasis(side, dir.clone().cross(side), dir).setPosition(pos)
      const bus = route.bus,
        l = bus ? 1.31 : 0.485,
        w = bus ? 0.268 : 0.197,
        h = bus ? 0.382 : 0.174
      const coat = bus ? 0xee8134 : paint[i % paint.length]
      piece(0, coat, 0, h * 0.425, 0, w, h * 0.63, l)
      piece(0, 0x122837, 0, h * 0.716, -0.008, w * 0.93, h * 0.51, l * (bus ? 0.956 : 0.614))
      piece(1, coat, 0, h * 0.976, -0.012, w * 0.83, 0.012, l * (bus ? 0.946 : 0.41))
      piece(1, 0x111920, 0, 0.038, 0, w * 0.97, 0.026, l * 0.925)
      piece(2, 0xff2109, 0, h * 0.565, -l * 0.505, w * 0.8, 0.009, 0.014)
      if (!bus && i % 4 === 2) piece(2, 0xffae33, 0, h + 0.019, 0, 0.078, 0.021, 0.033)
      for (const s of [-1, 1]) {
        piece(2, 0xc4ebff, s * w * 0.347, h * 0.498, l * 0.501, w * 0.235, 0.014, 0.013)
        piece(2, 0xff2805, s * w * 0.482, h * 0.566, -l * 0.417, 0.016, 0.021, l * 0.158)
        if (!bus && !route.street)
          piece(2, 0xffd18c, s * w * 0.479, h * 0.792, -0.005, 0.014, 0.027, l * 0.479)
        if (bus) {
          piece(2, 0xffcc87, s * w * 0.468, h * 0.804, 0, 0.013, 0.08, l * 0.914)
          piece(1, coat, s * w * 0.472, h * 0.791, 0, 0.023, 0.105, 0.033)
        }
        for (const a of [-1, 1]) {
          const r = bus ? 0.055 : 0.036
          piece(3, 0x111317, s * w * 0.424, r, l * 0.327 * a, 2 * r, 0.036, 2 * r)
          piece(3, 0x899399, s * (w * 0.424 + 0.019), r, l * 0.327 * a, r * 1.25, 0.005, r * 1.25)
        }
      }
    })
    for (const m of groups) {
      m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true
    }
  }
}
