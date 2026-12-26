import * as T from 'three/webgpu'
import { V, floor, pin, Batch, alloy, light, cube, rng } from './kit.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { boulevard } from './city.js'

export function transit(parent, level) {
  const random = rng(2253)
  const warm = light(0xffd68c, 5),
    white = light(0xc2e4ff, 4),
    red = light(0xff3011, 5)
  const count = level === 0 ? 420 : 1200,
    body = alloy(0x647488)
  const tires = alloy(0x101518, 0.22)
  const traffic = [body, warm, red, tires, tires, tires].map((m) => {
    const o = new T.InstancedMesh(m === body ? new RoundedBoxGeometry(1, 1, 1, 1, 0.22) : cube, m, count)
    o.frustumCulled = false
    parent.add(o)
    return o
  })
  const fleet = Array.from({ length: count }, (_, i) => {
    const dir = i % 2 === 0 ? 1 : -1
    return {
      dir,
      offset: random() * 2130,
      speed: dir * (1.45 + random() * 1.35),
      lane: 1 - dir * (0.45 + 0.54 * (Math.floor(i / 2) % 4)),
      size: 0.39 + random() * 0.22,
    }
  })
  const coach = new T.Group()
  const yellow = alloy(0xf5a63e, 0.24),
    glass = alloy(0x142838, 0.39, 0.21)
  const b = new Batch()
  const rounded = new RoundedBoxGeometry(1, 1, 1, 2, 0.11)
  const inside = light(0xffe6ba, 1.5)
  b.add(yellow, V(0, 0.147, 0), 0.294, 0.204, 1.21, 0, rounded)
  b.add(glass, V(0, 0.22, 0), 0.297, 0.14, 1.16)
  b.add(inside, V(0, 0.225, 0), 0.299, 0.087, 1.13)
  b.add(yellow, V(0, 0.302, 0), 0.301, 0.055, 1.22, 0, rounded)
  b.add(tires, V(0, 0.073, 0.6), 0.31, 0.024, 0.043)
  b.add(glass, V(0, 0.221, 0.601), 0.25, 0.112, 0.017, 0, rounded)
  b.add(inside, V(0, 0.226, 0.613), 0.226, 0.071, 0.004)
  b.add(glass, V(0, 0.219, 0.617), 0.008, 0.105, 0.01)
  b.add(body, V(0, 0.055, 0), 0.245, 0.064, 1.03)
  for (let j = 0; j < 7; j++) b.add(glass, V(0, 0.091 + j * 0.009, 0.606), 0.152, 0.004, 0.004)
  for (let j = -1; j <= 1; j++) b.add(red, V(j * 0.112, 0.297, 0.611), 0.027, 0.01, 0.006)
  for (let j = 0; j < 13; j++) b.add(glass, V(0, 0.355, j * 0.034 - 0.31), 0.194, 0.012, 0.012)
  b.add(body, V(0.01, 0.344, 0), 0.21, 0.025, 0.7)
  for (const s of [-1, 1]) {
    b.add(red, V(s * 0.118, 0.113, 0.61), 0.016, 0.052, 0.008)
    b.add(inside, V(s * 0.151, 0.131, 0), 0.004, 0.008, 1.15)
    b.add(warm, V(s * 0.11, 0.088, -0.61), 0.032, 0.028, 0.01)
    for (let i = -4; i < 5; i++) b.add(glass, V(s * 0.15, 0.22, i * 0.13), 0.012, 0.13, 0.014)
    for (const z of [-0.4, 0.376]) {
      b.add(tires, V(s * 0.138, 0.051, z), 0.11, 0.045, 0.11, Math.PI / 2, pin)
      b.add(body, V(s * 0.14, 0.051, z), 0.071, 0.048, 0.071, Math.PI / 2, pin)
    }
  }
  b.finish(coach)
  parent.add(coach)
  const wagons = []
  for (let i = 0; i < 12; i++) {
    const train = new Batch(),
      group = new T.Group(),
      z = 0
    train.add(body, V(0, 0, z), 0.52, 0.45, 2.48)
    train.add(white, V(0, 0.055, z), 0.531, 0.163, 2.36)
    train.add(warm, V(0, -0.13, z), 0.544, 0.047, 2.41)
    for (let j = -4; j <= 4; j++) train.add(glass, V(0, 0.055, z + j * 0.253), 0.54, 0.17, 0.044)
    train.finish(group)
    parent.add(group)
    wagons.push(group)
  }
  const pose = new T.Object3D()
  function lane(o, z, x, h) {
    o.position.copy(floor(boulevard(z) + x, h, z))
    o.up.copy(floor(boulevard(z) + x, 399, 0)).negate()
    o.lookAt(floor(boulevard(z + 1) + x, h, z + 1))
  }
  return (time) => {
    lane(coach, 585 - (time - 12) * 1.84, 2.53, 1.02)
    wagons.forEach((o, i) => lane(o, 845 - time * 16 + i * 2.55, -12, 4.59))
    fleet.forEach(({ offset, speed, dir, lane: x, size }, i) => {
      const z = ((offset + speed * time + 2130) % 2130) - 1050
      // Leave the tracking lane clear as the bus passes the camera.
      if (Math.abs(z - (585 - (time - 12) * 1.84)) < 14 && x > 1) x = -1.07
      lane(pose, z, x, 1.105)
      pose.scale.set(0.192, 0.099, size)
      pose.updateMatrix()
      traffic[0].setMatrixAt(i, pose.matrix)
      pose.translateY(0.063)
      pose.scale.set(0.17, 0.083, size * 0.62)
      pose.updateMatrix()
      traffic[3].setMatrixAt(i, pose.matrix)
      pose.translateY(-0.125)
      for (const j of [4, 5]) {
        pose.translateZ(j === 4 ? -size * 0.3 : size * 0.6)
        pose.scale.set(0.202, 0.08, 0.086)
        pose.updateMatrix()
        traffic[j].setMatrixAt(i, pose.matrix)
      }
      pose.translateZ(-size * 0.3)
      pose.translateY(0.065)
      pose.translateZ(dir * size * 0.5)
      pose.scale.set(0.153, 0.022, 0.018)
      pose.updateMatrix()
      traffic[1].setMatrixAt(i, pose.matrix)
      pose.translateZ(-dir * size)
      pose.updateMatrix()
      traffic[2].setMatrixAt(i, pose.matrix)
    })
    for (const o of traffic) o.instanceMatrix.needsUpdate = true
  }
}
