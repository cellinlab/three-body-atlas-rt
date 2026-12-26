import * as T from 'three/webgpu'
import { V, mesh, rng, tau, light, texture, halo, floor, clamp } from './kit.js'

function vapor() {
  const random = rng(78),
    samples = Float32Array.from({ length: 65536 }, random)
  function noise(x, y) {
    const at = (u, v) => samples[(u & 255) + (v & 255) * 256]
    const a = Math.floor(x),
      b = Math.floor(y)
    const t = x - a,
      s = y - b,
      f = t * t * (3 - 2 * t),
      g = s * s * (3 - 2 * s)
    return ((1 - f) * at(a, b) + f * at(a + 1, b)) * (1 - g) + ((1 - f) * at(a, b + 1) + f * at(a + 1, b + 1)) * g
  }
  function density(x, y) {
    let v = 0
    for (let i = 0, k = 3; i < 8; i++, k *= 2.07) v += noise(x * k + 32, y * k) * 0.51 ** i
    return v
  }
  const w = 512,
    h = 256,
    field = new Float32Array(w * h)
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) field[j * w + i] = density((i / w) * 2, j / h)
  return texture(w, h, (i, j) => {
    const v = field[j * w + i]
    const d = clamp(1 - ((i / w) * 2 - 1) ** 2 - ((j / h) * 2 - 1) ** 2, 0, 1)
    const l = clamp(0.53 + ((field[((j + 3) % h) * w + i] ?? v) - v) * 1.48 + 0.24 * d, 0, 1)
    return [240 * l, 248 * l, 255 * l, Math.floor(255 * clamp((v - 0.74) * 2 * d, 0, 1))]
  })
}

export function atmosphere(parent, quality) {
  const random = rng(1478),
    map = vapor()
  const clouds = []
  for (let i = 0; i < (quality ? 128 : 72); i++) {
    const a = random() * tau,
      z = random() * 3200 - 1450
    const width = 170 + random() * 310
    const mat = new T.SpriteMaterial({
      map,
      transparent: true,
      depthWrite: false,
      color: i % 4 === 0 ? 0xefd6b8 : 0xb9cbda,
      opacity: 0.19 + random() * 0.23,
      rotation: a + (random() - 0.5) * 0.89,
    })
    const cloud = new T.Sprite(mat)
    cloud.userData.threeRTEffect = true
    cloud.position.copy(floor(a * 400, 94 + random() * 178, z))
    cloud.scale.set(width, width * (0.14 + random() * 0.32), 1)
    parent.add(cloud)
    clouds.push([cloud, cloud.position.z])
  }
  const sources = []
  for (const z of [-1000, 0, 1000]) {
    const pos = V(0, 0, z),
      sun = new T.Group()
    sun.position.copy(pos)
    parent.add(sun)
    const orb = mesh(sun, new T.SphereGeometry(10, 48, 32), light(0xffe1a1, 22, { fog: false }))
    orb.castShadow = false
    halo(sun, 0xffbd66, 3.4, 280, V())
    halo(sun, 0xff9b48, 1.02, 920, V())
    const flare = halo(sun, 0xffd099, 1.1, 480, V())
    flare.scale.y = 8
    const key = new T.PointLight(0xffc284, 590000, 1910, 2)
    key.castShadow = true
    sun.add(key)
    sources.push({ orb, key, sun })
  }
  const fill = new T.HemisphereLight(0xa0cfff, 0x798ebb, 1.04)
  parent.add(fill)
  return (time, night) => {
    sources.forEach(({ key, orb, sun }, i) => {
      key.intensity = 590000 * (1 - night * 0.976)
      orb.material.color
        .set(0xffe7aa)
        .lerp(new T.Color(0xb5d9ff), night)
        .multiplyScalar(22 - 19 * night)
      const slip = clamp((time - 31) * 4, 0, 1) * Math.exp(-Math.max(0, time - 31.25) * 0.78)
      sun.position.x = slip * (12 - i * 3)
      for (const s of sun.children) if (s.isSprite) s.material.opacity = 1 - 0.9 * night
    })
    fill.intensity = 1.04 - 0.75 * night
    for (const [sprite, z] of clouds) sprite.position.z = z + Math.sin(time * 0.064) * 36
  }
}
