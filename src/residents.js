import * as T from 'three/webgpu'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { V, floor, rng, tau, ball, alloy, texture } from './kit.js'
import { antipode, bank } from './channel.js'
import { quay, tables, slope } from './market.js'
import { boulevard } from './city.js'

// A single draw per shape for all articulated figures. Local dimensions
// are in metres. Build each resident in the frame of their own pavement.
const bevel = new RoundedBoxGeometry(1, 1, 1, 1, 0.22)
const taper = new T.CylinderGeometry(0.49, 0.39, 1, 9)
const coat = new T.LatheGeometry(
  [
    [0.216, -0.5],
    [0.228, -0.45],
    [0.18, -0.14],
    [0.204, 0.28],
    [0.21, 0.38],
    [0.165, 0.452],
    [0.09, 0.5],
  ].map(([x, y]) => new T.Vector2(x, y)),
  13,
)
const jackets = [
  0xa4482c, 0x813422, 0x1c3b50, 0xeee6cc, 0x2c4958, 0x4f766b, 0xb58339, 0x8d9675, 0x374151, 0xdbc59c,
  0x684259, 0x32557a,
]
const pants = [0x25272c, 0x303b45, 0x55534f, 0x4e5563, 0x91715b, 0x344252]
const skin = [0xc78b6a, 0xf2b289, 0xd39976, 0x996251, 0xd8a27c]
const hair = [0x211815, 0x46342b, 0x171719, 0x6a5545, 0x948677]
const shoes = [0x242226, 0x493b34, 0xd2ceba]
const choose = (a, r) => a[Math.floor(r() * a.length)]
const mod = T.MathUtils.euclideanModulo

export function population() {
  const r = rng(9862),
    people = []
  function add(zone, x, u, pace, dir, mode = 'walk') {
    const size = 0.908 + r() * 0.155
    people.push({
      zone,
      x,
      u,
      pace,
      dir,
      mode,
      size,
      jacket: choose(jackets, r),
      pants: choose(pants, r),
      skin: choose(skin, r),
      hair: choose(hair, r),
      shoes: choose(shoes, r),
      style: Math.floor(r() * 12),
      phase: tau * r(),
    })
  }
  // Walking lanes are separated from furniture, lamp posts and the flight line.
  for (let i = 0; i < 65; i++) {
    add(
      'street',
      -38 + 58 * ((i + r() * 0.53) / 65),
      [1.58, 1.85, 3.444, 4.19][i % 4],
      0.103 + r() * 0.05,
      i % 2 ? 1 : -1,
    )
  }
  for (let i = 0; i < 38; i++) {
    add(
      'bus',
      532 + 74 * ((i + r() * 0.5) / 38),
      (i % 3 ? 1 : -1) * (2.575 + 0.178 * (i % 2)),
      0.106 + r() * 0.06,
      i % 2 ? 1 : -1,
    )
  }
  for (let i = 0; i < 12; i++) add('bus', 567 + i * 1.72, 2.561, 0, 1, 'wait')
  for (let k = 0; k < 38; k++)
    add('bank', -40 + k * 4.1 + r(), 1.26 + 0.41 * (k % 2), r() * 0.046 + 0.095, k % 2 ? 1 : -1)
  for (let i = 0; i < 13; i++) {
    add('dock', 16.7 + i * 0.407, -(i % 2 ? 2.07 : 0.71), 0, i % 2 ? -1 : 1, 'wait')
  }
  for (const [i, x] of tables.entries()) {
    for (const sign of [-1, 1]) if (i % 4 || sign < 0) add('street', x + 0.078 * sign, 3.77, 0, -sign, 'sit')
  }
  for (let i = 0; i < 12; i++) add('street', 12.22 - i * 1.79, 0.65, 0, 1, 'watch')
  return people
}
export function place(p, time) {
  const { zone, dir, u, mode } = p
  const t = time - (zone === 'bus' ? 8 : 60)
  const v = p.pace * dir
  const x = p.x + (t * v) / (zone === 'bus' ? 1 : Math.hypot(1, slope(p.x)))
  let pos, front
  if (zone === 'bus') {
    const path = (z) => floor(boulevard(z) + 1 + u, 1.032, z)
    pos = path(x)
    front = path(x + dir * 0.015).sub(pos)
  } else if (zone === 'bank') {
    const path = (s) => floor(antipode + s, 1.023, bank(s, 1) + u)
    pos = path(x)
    front = path(x + dir * 0.015).sub(pos)
  } else {
    const h = zone === 'dock' ? 1.139 : 1.131
    pos = quay(x, u, h)
    front = quay(x + dir * 0.005, u, h).sub(pos)
  }
  const up = V(-pos.x, -pos.y, 0).normalize()
  front.normalize()
  if (mode === 'wait' || mode === 'watch')
    front.applyAxisAngle(up, (mode === 'wait' ? 1.28 : -1.56) + Math.sin(p.phase) * 0.27)
  const side = up.clone().cross(front).normalize()
  front = side.clone().cross(up)
  return { pos, front, up, side }
}
export function streetLife(city, quality) {
  const profiles = population()
  const bodyMat = alloy(0xffffff, 0.015, 0.74)
  const contact = texture(32, 32, (x, y) => [
    0,
    0,
    0,
    215 * Math.max(0, 1 - ((x - 15.5) ** 2 + (y - 15.5) ** 2) / 249) ** 2,
  ])
  const mark = new T.MeshBasicMaterial({
    map: contact,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
  })
  const disk = new T.PlaneGeometry().rotateX(-Math.PI / 2)
  function pool(shape, n, mat = bodyMat) {
    const o = new T.InstancedMesh(shape, mat, n * profiles.length)
    o.instanceMatrix.setUsage(T.DynamicDrawUsage)
    o.frustumCulled = false
    o.castShadow = mat === bodyMat
    if (mat === mark) o.userData.threeRTEffect = true
    city.add(o)
    return o
  }
  const round = pool(ball, 20),
    rect = pool(bevel, 8),
    limb = pool(taper, 10),
    outer = pool(coat, 1),
    footprint = pool(disk, 1, mark)
  const parts = [round, rect, limb, outer, footprint]
  const local = new T.Object3D(),
    frame = new T.Matrix4(),
    shape = new T.Matrix4(),
    color = new T.Color()
  const axis = V(0, 1, 0),
    vect = V()
  function emit(m, c) {
    local.updateMatrix()
    shape.multiplyMatrices(frame, local.matrix)
    m.setMatrixAt(m.count, shape)
    if (m !== footprint) m.setColorAt(m.count, color.set(c))
    m.count++
  }
  function piece(m, c, x, y, z, w, h, d, rx = 0, ry = 0) {
    local.position.set(x, y, z)
    local.rotation.set(rx, ry, 0)
    local.scale.set(w, h, d)
    emit(m, c)
  }
  function bone(c, x1, y1, z1, x2, y2, z2, w) {
    vect.set(x1 - x2, y1 - y2, z1 - z2)
    local.position.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2)
    local.scale.set(w, vect.length() + w * 0.5, w)
    local.quaternion.setFromUnitVectors(axis, vect.normalize())
    emit(limb, c)
  }
  return (t, camera) => {
    for (const m of parts) m.count = 0
    for (const p of profiles) {
      const { pos, front, up, side } = place(p, t)
      const dist = pos.distanceTo(camera.position)
      if (dist > (quality ? 95 : 64)) continue
      frame
        .makeBasis(side, up, front)
        .scale(vect.setScalar(p.size * 0.1))
        .setPosition(pos)
      const sitting = p.mode === 'sit',
        walk = p.mode === 'walk',
        style = p.style
      const stride = tau * ((t * p.pace * 10) / (1.39 * p.size)) + p.phase
      const sway = Math.sin(t * 1.68 + p.phase),
        turn = 0.21 * Math.sin(0.8 * t + p.phase)
      const hip = sitting ? 0.55 : walk ? 0.918 + 0.019 * Math.cos(stride * 2) : 0.923
      const lean = sitting ? 0.122 : walk ? 0.049 : 0.01
      const bob = hip + 0.517 + sway * 0.007
      const hem = style % 4 === 0 && !sitting ? 0.26 : 0
      piece(footprint, 0, 0, 0.018, 0, 0.89, 1, 1.21)
      piece(outer, p.jacket, 0, bob - 0.223 - hem * 0.5, lean * 0.63, 1.1, 0.62 + hem, 0.72, lean)
      piece(round, p.pants, 0, hip - 0.035, 0, 0.342, 0.21, 0.265)
      piece(round, p.skin, 0, bob + 0.053, lean, 0.118, 0.169, 0.14)
      piece(round, p.skin, 0, bob + 0.218, lean + 0.013, 0.175, 0.245, 0.201, 0.08, turn)
      piece(round, p.hair, 0, bob + 0.282, lean - 0.009, 0.197, 0.171, 0.211, 0.15, turn)
      piece(round, p.hair, 0, bob + 0.223, lean - 0.044, 0.189, style % 3 ? 0.172 : 0.31, 0.156)
      if (style % 4 === 2) piece(round, p.hair, 0, bob + 0.314, lean - 0.108, 0.123, 0.138, 0.12)
      if (style % 4 === 0) piece(round, 0x27262e, 0, bob + 0.309, lean + 0.041, 0.22, 0.057, 0.293, -0.05)
      piece(round, p.skin, 0.11 * Math.sin(turn), bob + 0.211, lean + 0.11, 0.041, 0.053, 0.041)
      if (style % 3 === 1) piece(rect, 0x2b342f, 0, bob - 0.22, lean - 0.195, 0.317, 0.42, 0.164, 0.045)
      if (style % 5 === 2) piece(rect, 0xa4784b, 0.227, hip - 0.143, 0.012, 0.113, 0.31, 0.302)
      if (style % 3 === 2) piece(round, 0xe8be88, 0, bob + 0.02, lean, 0.28, 0.114, 0.244)
      for (const s of [-1, 1]) {
        const q = mod(stride / tau + (s < 0 ? 0.5 : 0), 1)
        const lift = walk && q > 0.5 ? Math.sin((q - 0.5) * tau) : 0
        // Stance foot moves backwards at the walking speed in body space.
        const footZ = sitting
          ? 0.438
          : walk
            ? q < 0.5
              ? 0.3475 - q * 1.39
              : -0.3475 * Math.cos((q - 0.5) * tau)
            : 0.067 * s
        const ankle = 0.076 + 0.14 * lift
        const dy = hip - ankle,
          dz = footZ
        const bend = Math.sqrt(Math.max(0, 0.455 ** 2 - (dy * dy + dz * dz) / 4)) / Math.hypot(dy, dz)
        const kneeY = (hip + ankle) * 0.5 + dz * bend
        const kneeZ = footZ * 0.5 + dy * bend
        const x = s * 0.104
        bone(p.pants, x, hip, 0, x, kneeY, kneeZ, 0.174)
        bone(p.pants, x, kneeY, kneeZ, x, ankle, footZ, 0.132)
        piece(rect, p.shoes, x, 0.055 + 0.14 * lift, footZ + 0.047, 0.122, 0.102, 0.272, lift * 0.27)
        const swing = walk ? -footZ * 0.67 : 0
        const elbow = lean + swing * 0.46 - 0.044
        const wrist = sitting ? 0.318 : walk ? swing + 0.035 : 0.095 + sway * 0.023
        const handY = sitting ? hip + 0.249 : hip - 0.132 + 0.062 * Math.abs(swing)
        bone(p.jacket, s * 0.188, bob - 0.041, lean, s * 0.235, hip + 0.207, elbow, 0.127)
        bone(p.jacket, s * 0.235, hip + 0.207, elbow, s * 0.243, handY + 0.068, wrist, 0.107)
        piece(round, p.skin, s * 0.243, handY + 0.019, wrist, 0.082, 0.143, 0.088)
        if (dist < 2.8)
          piece(
            round,
            0x352c27,
            s * 0.04 + 0.1 * Math.sin(turn),
            bob + 0.24,
            lean + 0.104 - s * 0.044 * Math.sin(turn),
            0.019,
            0.011,
            0.009,
          )
      }
    }
    for (const m of parts) {
      m.visible = m.count > 0
      if (m.count) {
        m.instanceMatrix.needsUpdate = true
        if (m.instanceColor) m.instanceColor.needsUpdate = true
      }
    }
  }
}
