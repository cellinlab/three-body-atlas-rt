import { coachZ } from './director.js'
import { cityBus } from './coach.js'
import * as T from 'three/webgpu'
import { V, floor, pin, Batch, alloy, light, cube, rng } from './kit.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { boulevard } from './city.js'

export function transit(parent, level, maps) {
  const random = rng(2253)
  const warm = light(0xffd68c, 5),
    white = light(0xc2e4ff, 4),
    red = light(0xff3011, 5)
  const count = level === 0 ? 420 : 1200,
    body = alloy(0x647488)
  const tires = alloy(0x101518, 0.22)
  const traffic = [body, warm, red, tires, tires, tires].map((m) => {
    const o = new T.InstancedMesh(
      m === body || m === tires ? new RoundedBoxGeometry(1, 1, 1, 1, 0.28) : cube,
      m,
      count,
    )
    o.frustumCulled = false
    parent.add(o)
    return o
  })
  const fleet = Array.from({ length: count }, (_, i) => {
    const dir = i % 2 === 0 ? 1 : -1
    let offset = random() * 2130
    // Keep traffic out of the tracking corridor for the entire shot, without lane jumps.
    if (dir < 0 && offset > 1610 && offset < 1714) offset -= 475
    return {
      dir,
      offset,
      speed: dir * (1.45 + random() * 1.35),
      lane: 1 - dir * (0.45 + 0.54 * (Math.floor(i / 2) % 4)),
      size: 0.39 + random() * 0.22,
    }
  })
  const coach = cityBus(maps)
  const glass = alloy(0x142838, 0.39, 0.21)
  parent.add(coach)
  const nearby = [
    [584.85, 1.45, 2.26, 0x455159],
    [578.8, 1.99, 2.09, 0xc0bdbc],
    [566.2, 2.53, 1.93, 0x54433d],
    [570.8, 1.45, 2.46, 0x213a45],
    [580.1, 3.05, 1.69, 0xaba79e],
    [566.4, 3.05, 1.83, 0x858d9a],
  ].map(([start, x, v, color]) => {
    const group = new T.Group(),
      b = new Batch()
    const curved = new RoundedBoxGeometry(1, 1, 1, 2, 0.21)
    const metal = alloy(color, 0.5, 0.29)
    b.add(metal, V(0, 0.073, 0), 0.191, 0.094, 0.482, 0, curved)
    b.add(glass, V(0, 0.109, 0.005), 0.183, 0.093, 0.297, 0, curved)
    b.add(metal, V(0, 0.154, 0.013), 0.151, 0.009, 0.193, 0, curved)
    b.add(tires, V(0, 0.06, 0.232), 0.18, 0.018, 0.019)
    b.add(red, V(0, 0.1, 0.239), 0.15, 0.003, 0.006)
    for (const side of [-1, 1]) {
      b.add(red, V(side * 0.072, 0.094, 0.24), 0.034, 0.011, 0.005)
      b.add(white, V(side * 0.069, 0.083, -0.239), 0.042, 0.008, 0.006)
      b.add(metal, V(side * 0.09, 0.126, 0), 0.006, 0.04, 0.008)
      b.add(metal, V(side * 0.106, 0.118, -0.106), 0.024, 0.011, 0.014, 0, curved)
      for (const z of [-0.156, 0.147]) {
        b.add(tires, V(side * 0.083, 0.036, z), 0.075, 0.034, 0.075, Math.PI / 2, pin)
        b.add(body, V(side * 0.101, 0.036, z), 0.047, 0.004, 0.047, Math.PI / 2, pin)
      }
    }
    b.finish(group)
    parent.add(group)
    return { group, start, x, v }
  })
  const brake = new T.PointLight(0xff260c, 0.019, 0.83, 2)
  brake.position.set(0, 0.11, 0.72)
  coach.add(brake)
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
    lane(coach, coachZ(time), 2.53, 1.003)
    nearby.forEach(({ group, start, x, v }) => lane(group, start - (time - 12) * v, x, 1.001))
    brake.visible = time < 18
    wagons.forEach((o, i) => lane(o, 845 - time * 16 + i * 2.55, -12, 4.59))
    fleet.forEach(({ offset, speed, dir, lane: x, size }, i) => {
      const z = ((offset + speed * time + 2130) % 2130) - 1050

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
      pose.scale.set(0.147, 0.009, 0.016)
      pose.updateMatrix()
      traffic[1].setMatrixAt(i, pose.matrix)
      pose.translateZ(-dir * size)
      pose.updateMatrix()
      traffic[2].setMatrixAt(i, pose.matrix)
    })
    for (const o of traffic) o.instanceMatrix.needsUpdate = true
  }
}
