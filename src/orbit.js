import { tile } from './materials.js'
import * as T from 'three/webgpu'
import { normalWorld, positionWorld, cameraPosition, texture as sample, uv, vec3 } from 'three/tsl'
import { V, R, tau, spin, rng, Batch, alloy, light, mesh, ring, texture, halo, oct, ball } from './kit.js'

const steel = alloy(0x8292a1, 0.58, 0.36),
  gun = alloy(0x273443, 0.58, 0.31),
  trim = alloy(0xae663b, 0.62)
const cold = light(0x9acffe, 2.6),
  warm = light(0xffb97b, 2.8),
  beacon = light(0xff4728, 6)

function plateMap() {
  const rand = rng(461)
  const paint = new Uint8Array(1024 * 1024)
  function rect(x, y, w, h, c) {
    for (let j = y; j < y + h; j++) paint.fill(c, j * 1024 + x, j * 1024 + x + w)
  }
  for (let x = 0; x < 1024; x += 32)
    for (let y = 0; y < 1024; y += 64) {
      const ink = rand() * 100 + 94
      rect(x + 1, y + 1, 31, 62, ink)
      for (let i = 0; i < 7; i++)
        rect(
          x + 2 + ((rand() * 18) | 0),
          y + 2 + ((rand() * 38) | 0),
          3 + ((rand() * 9) | 0),
          1 + ((rand() * 19) | 0),
          ink * (0.52 + rand() * 0.6),
        )
      if (rand() < 0.18) for (let i = 0; i < 9; i++) rect(x + 5, y + i * 4 + 4, 21, 2, 26)
      for (let j = 0; j < 4; j++) rect(x + 3 + 24 * (j % 2), y + 3 + 56 * (j >> 1), 2, 2, 46)
    }
  return texture(1024, 1024, (x, y) => {
    const v = paint[x + 1024 * y] + rand() * 14
    return [v * 0.93, v * 0.99, v * 1.05]
  })
}
function cap(parent, z, material) {
  const face = mesh(parent, new T.CircleGeometry(R, 196), material, V(0, 0, z))
  face.rotation.y = z > 0 ? Math.PI : 0
  for (let r = 35; r <= 395; r += 30) {
    ring(parent, r, z, 2.7, gun)
    ring(parent, r + 2.7, z - Math.sign(z), 0.53, r % 4 ? warm : cold)
  }
  const beams = new Batch()
  for (let i = 0; i < 52; i++) {
    const a = (i * tau) / 52
    const p = (r, d) => V(Math.cos(a) * r, Math.sin(a) * r, z - Math.sign(z) * d)
    beams.beam(steel, p(22, 3), p(400, 3), 2.1, 3)
    beams.beam(i % 3 ? cold : warm, p(30, 4.35), p(396, 4.35), 0.31)
    for (let j = 1; j <= 14; j++) beams.add(gun, p(27 * j, 3.2), 3.6, 5, 4, a)
  }
  // Populate the 8 km end wall with stepped piers, transfer locks and service lights.
  const rand = rng(110),
    brass = light(0xffd7a6, 1.7)
  for (let radius = 47; radius < 390; radius += 30) {
    const count = Math.floor((tau * radius) / 7)
    for (let j = 0; j < count; j++) {
      const a = (j * tau) / count,
        h = 2 + rand() ** 3 * 17,
        width = rand() * 3.7 + 2.2
      const pos = (d, r = 0) => V(Math.cos(a) * (radius + r), Math.sin(a) * (radius + r), z - Math.sign(z) * d)
      beams.add(rand() > 0.32 ? material : gun, pos(h / 2), 7 + rand() * 8, width, h, a)
      beams.add(steel, pos(h + 0.47), 5, width * 0.81, 1, a)
      if (rand() < 0.41) beams.add(rand() > 0.36 ? brass : cold, pos(h + 1.01), 3.45, 0.24, 0.19, a)
      if (j % 11 === 0) {
        beams.add(trim, pos(h + 3), 1.4, 1.4, 6, a)
        beams.add(beacon, pos(h + 6.2), 0.27, 0.27, 0.41, a)
      }
    }
  }
  beams.finish(parent)
  ring(parent, 24, z, 7, steel)
  ring(parent, 21, z - Math.sign(z) * 6, 0.56, cold)
  for (let j = 0; j < 5; j++)
    ring(parent, 17 + j * 1.3, z - Math.sign(z) * (7 + j * 3.2), 0.34, j === 4 ? brass : steel)
  const workLight = new T.PointLight(0xffb974, 92000, 440, 2)
  workLight.position.set(-94, 72, z - Math.sign(z) * 111)
  parent.add(workLight)
}

// The port is a disc on the end of the habitat. All deck heights point along +Z.
function port(habitat, material, level, maps) {
  const dock = new T.Group()
  dock.position.z = 2250
  habitat.add(dock)
  const rand = rng(391),
    b = new Batch()
  const deck = mesh(dock, new T.CircleGeometry(408, 256), material)
  deck.castShadow = false
  const cabins = alloy(0x1a2737, 0.64, 0.16),
    ivory = alloy(0xd5d7d8, 0.36, 0.38, {
      map: tile(maps.panels, 4, 2),
      bumpMap: maps.panels,
      bumpScale: 0.022,
    })
  for (let i = 0; i < 13; i++) {
    const r = i * 31 + 22
    ring(dock, r, 0, 2.1, gun)
    ring(dock, r + 1.4, 1.75, 0.092, i % 3 ? cold : warm)
    for (let n = 0; n < 24; n++) {
      const a = (n * tau) / 24
      ring(dock, r - 3, 0.55, 0.104, n % 4 ? warm : cold, 0.137, a, 10)
    }
  }
  for (let n = 0; n < 60; n++) {
    const a = (n * tau) / 60
    const p = (r, h) => V(Math.sin(a) * r, -Math.cos(a) * r, h)
    if (n % 5 === 0) {
      b.beam(gun, p(25, 1), p(400, 1), 4.4, 1.1)
      b.beam(warm, p(25, 1.65), p(400, 1.65), 0.08)
    }
    for (let j = 0; j < 12; j++) {
      const r = j * 31 + 36
      if (r < 115 && n % 3) continue
      if ((n < 5 || n > 55) && r > 90 && r < 260) continue
      const h = 1 + rand() ** 3 * 13
      b.add(rand() < 0.55 ? steel : gun, p(r, h * 0.5), 6 + rand() * 5, 6 + rand() * 9, h, a)
      b.add(steel, p(r, h), 3, 8, 1.3, a)
      b.add(n % 3 ? cold : warm, p(r, h - 0.24), 5, 10, 0.43, a)
      if (n % 4 === 0) b.add(beacon, p(r, h + 1), 0.55, 0.55, 0.55, a, ball)
    }
  }
  for (let j = 0; j < (level === 0 ? 135 : 480); j++) {
    const x = rand() * 158 - 79,
      y = rand() * 139 - 249,
      size = rand() * 0.7 + 0.4
    if (Math.abs(x) < 25 && Math.abs(y + 164) < 23) continue
    b.add(ivory, V(x, y, 1), size, size * 2.4, size, 0, ball)
    b.add(cabins, V(x, y + size * 0.26, 1 + size * 0.22), size * 0.87, size * 1.56, size * 0.84, 0, ball)
    for (const sign of [-1, 1]) {
      b.add(steel, V(x + sign * 0.57 * size, y - 0.24, 0.87), 0.38, 1.4, 0.42, 0, oct)
      b.add(cold, V(x + sign * 0.57 * size, y - 0.75, 0.87), 0.28, 0.4, 0.33)
    }
  }
  b.finish(dock)
  const tower = new Batch()
  for (let x = -90; x <= 90; x += 9) {
    tower.add(gun, V(x, -124, 7), 1.28, 1.28, 14)
    tower.add(warm, V(x, -124, 14), 0.65, 0.65, 0.75)
    tower.beam(steel, V(x, -124, 12), V(x + 9, -124, 6), 0.5)
    tower.beam(steel, V(x, -124, 6), V(x + 9, -124, 12), 0.5)
  }
  tower.add(gun, V(0, -124, 11), 190, 3.1, 3.6)
  tower.add(cold, V(0, -125.7, 10), 190, 0.24, 0.33)
  const concourse = alloy(0x747777, 0.43, 0.31, {
    map: maps.lobby,
    emissive: 0xb1b3be,
    emissiveMap: maps.lobby,
  })
  for (let j = -16; j <= 16; j++) {
    const x = j * 5.68
    tower.add(concourse, V(x, -126, 10.97), 5.64, 0.91, 1.6)
    tower.add(ivory, V(x, -126.43, 12.13), 5.66, 1.98, 0.35)
    tower.add(gun, V(x, -126.51, 11.2), 0.14, 0.12, 1.9)
    tower.add(steel, V(x, -126.5, 9.88), 5.66, 1.12, 0.09)
    tower.add(gun, V(x, -126.95, 10.33), 0.058, 0.055, 0.92)
    tower.add(trim, V(x, -126.95, 10.7), 5.68, 0.058, 0.053)
    tower.add(steel, V(x, -126.73, 8.33), 0.11, 0.12, 3.1)
    for (let k = 0; k < 8; k++) tower.add(steel, V(x - 2.46 + k * 0.7, -127.12, 12.47), 0.58, 0.7, 0.27)
  }
  for (let j = 0; j < 24; j++)
    for (const side of [-1, 1]) {
      tower.add(steel, V(side * 5.26, -183 + 2.17 * j, 0.12), 0.16, 1.76, 0.21)
      tower.add(warm, V(side * 5.26, -183 + 2.17 * j, 0.24), 0.081, 0.11, 0.08)
      if (j % 3 === 0) tower.add(ivory, V(side * 5.8, -183 + 2.17 * j, 0.34), 0.82, 1.92, 0.67)
    }
  tower.finish(dock)
  const craft = []
  for (const x of [-12, 11, 26, -33]) {
    const ship = new T.Group()
    ship.position.set(x, -153 + Math.abs(x) * 0.22, 2.9)
    dock.add(ship)
    craft.push(ship)
    const pod = (m, y, z, a, b, c) => {
      const hull = mesh(ship, new T.SphereGeometry(1, 40, 20), m, V(0, y, z))
      hull.scale.set(a, b, c)
    }
    pod(ivory, 0, 0, 3, 8.6, 2.1)
    const details = new Batch()
    for (const s of [-1, 1]) {
      details.beam(steel, V(s * 1.54, 1, -1), V(s * 2.18, 1, -2.68), 0.19)
      details.add(gun, V(s * 2.18, 1, -2.71), 0.66, 1.64, 0.24)
      details.add(steel, V(s * 1.1, -1, -0.8), 0.88, 7.23, 0.92)
      details.beam(ivory, V(s * 2, 2.51, 0), V(s * 5.88, -2.4, -0.31), 0.94, 0.24)
      details.beam(gun, V(s * 2, -2.61, 0), V(s * 5.88, -2.4, -0.31), 0.65, 0.22)
      details.beam(trim, V(s * 2.4, -3.37, 0), V(s * 3.1, -4.8, 2.33), 0.44)
      details.add(beacon, V(s * 5.88, -2.4, -0.31), 0.12, 0.11, 0.12)
      for (let k = 0; k < 12; k++) {
        details.add(steel, V(s * 2.87, -4.55 + k * 0.44, 0), 2.1, 0.09, 2.1, 0, oct)
        details.add(cabins, V(s * 2.76, -3.8 + k * 0.59, 0.45), 0.19, 0.39, 0.18)
      }
    }
    details.finish(ship)
    pod(cabins, 2, 0.91, 2.44, 5.45, 1.64)
    for (let j = -1; j <= 1; j++) {
      const flange = mesh(ship, new T.TorusGeometry(2.9, 0.08, 6, 48), steel, V(0, j * 1.46, 0))
      flange.rotation.x = Math.PI / 2
      flange.scale.y = 0.75
    }
    for (const sign of [-1, 1]) {
      const p = V(2.85 * sign, -1.6, 0)
      mesh(ship, new T.CylinderGeometry(0.84, 1.06, 6, 24), gun, p)
      mesh(ship, new T.CylinderGeometry(0.56, 0.62, 1, 24), cold, p.clone().add(V(0, -2.86, 0)))
      halo(ship, 0x9fc9ff, 1.26, 5.2, p.clone().add(V(0, -3.6, 0)))
    }
  }
  return (t) => {
    const u = Math.min(5.6, Math.max(t - 47.7, 0))
    const shuttle = craft[1]
    shuttle.position.set(11 - u * u * 0.42, -150.58 + u ** 3 * 0.88, 2.9 + u * u * 1.98)
    shuttle.rotation.x = 0.38 * Math.min(1, u)
  }
}

function station(habitat, deck, metal, level, maps) {
  const skin = tile(maps.panels, 64, 109)
  const casing = alloy(0x6b7989, 0.49, 0.45, { map: skin, bumpMap: skin, bumpScale: 0.118 })
  const shell = mesh(habitat, new T.CylinderGeometry(404, 404, 4500, 256, 1, true), casing)
  shell.rotation.x = Math.PI / 2
  const rand = rng(8412),
    b = new Batch()
  for (let i = 0; i <= 18; i++) {
    const z = i * 250 - 2250
    ring(habitat, 406, z, 11, gun)
    ring(habitat, 416, z, 2.6, steel)
    ring(habitat, 413, z - 13, 1.75, i % 3 ? warm : cold)
    if (i % 3 === 0) ring(habitat, 413, z + 21, 6, trim)
  }
  for (let j = 0; j < 64; j++) {
    const a = (j * tau) / 64
    const p = (r, z) => V(Math.sin(a) * r, -Math.cos(a) * r, z)
    if (j % 4 === 0) b.add(gun, p(414, 0), 16, 17, 4500, a)
    for (let i = 0; i < 48; i++) {
      const z = 1260 + i * 20
      b.add(metal, p(408, z), 35, 5 + rand() * 9, 18, a)
      if (i % 3 === 0) b.add(steel, p(414, z), 32, 1.9, 1.9, a)
      for (let k = -1; k < 2; k++) {
        b.add(rand() > 0.5 ? gun : steel, p(413, z + k * 5.2), 3 + rand() * 13, rand() * 6 + 1, 4, a)
        if (rand() < 0.15) b.add(rand() < 0.7 ? warm : cold, p(417, z + k * 5.2), 4.4, 1.5, 0.8, a)
      }
    }
    for (let n = 0; n < 85; n++) {
      const z = n * 52 - 2205
      if (rand() < 0.42) continue
      const h = rand() ** 3 * 29 + 2
      b.add(rand() > 0.6 ? steel : gun, p(404 + h / 2, z), 12 + rand() * 23, h, 12 + rand() * 36, a)
      if (rand() > 0.62) b.add(rand() > 0.5 ? cold : warm, p(404 + h, z), 12, 1.3, 2.4, a)
    }
  }
  b.finish(habitat)
  return port(habitat, deck, level, maps)
}

function planets(space, jupiter, europa) {
  const giant = new T.MeshBasicNodeMaterial(),
    ice = new T.MeshBasicNodeMaterial()
  const n = normalWorld
  const edge = n.dot(cameraPosition.sub(positionWorld).normalize()).abs().oneMinus().pow(4)
  giant.colorNode = sample(jupiter, uv())
    .rgb.mul(vec3(0.156, 0.12, 0.102))
    .add(edge.pow(2).mul(vec3(1.38, 0.45, 0.12)))
    .add(vec3(0.006, 0.012, 0.021))
  ice.colorNode = sample(europa, uv())
    .rgb.mul(vec3(0.8, 1.26, 1.77))
    .mul(
      n
        .dot(vec3(0.58, 0.7, -0.36))
        .mul(0.72)
        .add(0.54)
        .max(0.065),
    )
    .add(edge.mul(vec3(0.24, 0.46, 0.65)))
  const globe = mesh(space, new T.SphereGeometry(43000, 256, 128), giant, V(-14900, 16800, -57800))
  globe.rotation.set(-0.1, 1, -0.34)
  const moon = mesh(space, new T.SphereGeometry(1530, 192, 128), ice)
  moon.rotation.set(-0.5, 1.4, 0.52)
  const dust = rng(1285)
  for (let n = 0; n < 3; n++) {
    const starGeo = new T.BufferGeometry(),
      stars = []
    for (let i = 0; i < [23600, 6100, 690][n]; i++) {
      const phi = tau * dust(),
        cos = dust() * 2 - 1
      stars.push(...V().setFromSphericalCoords(90700, Math.acos(cos), phi).toArray())
    }
    starGeo.setAttribute('position', new T.Float32BufferAttribute(stars, 3))
    const obj = new T.Points(
      starGeo,
      new T.PointsMaterial({
        sizeAttenuation: false,
        size: 1 + n * 0.59,
        color: [0x52647e, 0xb7d2fd, 0xffe1a5][n],
      }),
    )
    obj.userData.threeRTEffect = true
    space.add(obj)
  }
  return (time) => {
    const seconds = time - 51.45
    moon.position.set(-seconds * 1430, 1620 + seconds * seconds * 482, 3420 + seconds * seconds * 153)
    moon.rotation.y = 1.7 + 0.049 * seconds
    moon.visible = time < 57
  }
}
function flotilla(parent, metal) {
  const random = rng(493)
  const b = new Batch()
  for (let i = 0; i < 25; i++) {
    const g = new T.Group()
    g.position.set(
      ((i % 4) - 2.12) * 6150 + random() * 1750,
      (random() - 0.5) * 3500 - 870 * (i % 4),
      -8350 - 6570 * Math.floor(i / 4),
    )
    g.rotation.set(random() - 0.4, random() - 0.44, random() * tau)
    const r = i === 0 ? 1860 : 420 + random() * 690,
      wheel = i % 5 === 2
    const stretch = i === 0 ? 1 : 1 + random() * 1.4
    if (wheel) {
      ring(g, r, 0, r * 0.144, metal)
      for (const sign of [-1, 1]) {
        ring(g, r, sign * r * 0.145, r * 0.014, warm, tau, 0, 76)
        ring(g, r * 1.1, sign * r * 0.078, r * 0.042, gun, tau, 0, 76)
      }
      for (let k = 0; k < 7; k++) {
        const o = mesh(g, new T.CylinderGeometry(16, 23, r * 2, 8), steel)
        o.rotation.z = (k * tau) / 14
      }
      mesh(g, new T.SphereGeometry(r * 0.24, 24, 12), gun)
      ring(g, r * 0.245, 0, r * 0.022, cold, tau, 0, 48)
    } else {
      const o = mesh(g, new T.SphereGeometry(r, 52, 40), metal)
      o.scale.z = stretch
      for (let j = -4; j <= 4; j++) {
        const w = j * 0.225,
          a = r * Math.sqrt(1 - w * w)
        ring(g, a, r * stretch * w, r * 0.027, gun, tau, 0, 64)
        ring(g, a + r * 0.025, r * stretch * w, r * 0.009, j % 3 ? warm : cold, tau, 0, 64)
      }
      const rib = new T.TorusGeometry(r * 1.009, r * 0.011, 6, 48)
      for (let k = 0; k < 8; k++) {
        const o = mesh(g, rib, steel)
        o.rotation.set(Math.PI / 2, 0, (k * Math.PI) / 8, 'ZXY')
        o.scale.y = stretch
      }
      for (const side of [-1, 1]) {
        ring(g, r * 0.21, r * stretch * side, r * 0.068, gun, tau, 0, 48)
        ring(g, r * 0.15, (r * stretch + r * 0.057) * side, r * 0.018, cold, tau, 0, 48)
      }
    }
    parent.add(g)
  }
  for (let i = 0; i < 1950; i++) {
    const z = -random() * 30000 - 1200,
      x = (random() - 0.6) * 22400
    const y = 750 * Math.sin(z * 0.00057 + x * 0.00031) + (random() - 0.5) * 5880
    b.add(i % 7 ? cold : warm, V(x, y, z), 6, 7, 26 + random() * 47)
  }
  b.finish(parent)
}

export async function exterior(space, city, level, maps) {
  const loader = new T.TextureLoader()
  const [gas, ice] = await Promise.all(
    ['hubble', 'europa'].map((name) => loader.loadAsync('./maps/' + name + '.jpg')),
  )
  gas.colorSpace = ice.colorSpace = T.SRGBColorSpace
  const skin = plateMap(),
    mat = (u, v) => {
      const m = skin.clone()
      m.repeat.set(u, v)
      m.needsUpdate = true
      return alloy(0xdde1e6, 0.41, 0.55, { map: m, bumpMap: m, bumpScale: 0.24, side: T.DoubleSide })
    }
  const tarmac = tile(maps.panels, 138, 138)
  const deck = alloy(0x6e7780, 0.46, 0.46, {
      map: tarmac,
      bumpMap: tarmac,
      bumpScale: 0.018,
      side: T.DoubleSide,
    }),
    metal = mat(18, 26)
  cap(city, 2250, deck)
  cap(city, -2250, deck)
  const habitat = new T.Group()
  space.add(habitat)
  const traffic = station(habitat, deck, metal, level, maps)
  const move = planets(space, gas, ice)
  flotilla(space, metal)
  const deckLight = new T.PointLight(0xffc88c, 210, 110)
  deckLight.position.set(-4, -131, 2267)
  space.add(deckLight)
  const key = new T.DirectionalLight(0xffcba8, 1.65)
  key.position.set(-2, 3, 1)
  const rim = new T.DirectionalLight(0x93c8ff, 2.35)
  rim.position.set(2, 1, -3)
  space.add(key, rim, new T.AmbientLight(0x91b2e6, 0.31))
  return (time) => {
    move(time)
    traffic(time)
    deckLight.visible = time < 57
    habitat.rotation.z = time < 57 ? 0 : (time - 57) * spin
  }
}
