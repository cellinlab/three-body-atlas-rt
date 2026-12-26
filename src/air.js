import * as T from 'three/webgpu'
import { V, mesh, rng, tau, light, texture, halo, floor, clamp } from './kit.js'

// Cumulus banks follow the gravity vector at their own location. Each bank
// has a sun-facing crest and a lower wispy fragment at a different depth.
export function atmosphere(parent, quality, maps) {
  const random = rng(1478),
    clouds = []
  const veil = texture(128, 128, (x, y) => {
    const v = Math.round(255 * Math.max(0, 1 - ((x - 64) ** 2 + (y - 64) ** 2) / 4032) ** 2)
    return [255, 255, 255, v]
  })
  function cloud(s, h, z, w, height, tilt, opacity, base, thin) {
    const mat = new T.SpriteMaterial({
      map: thin ? veil : maps.cloud,
      alphaMap: thin ? null : maps.cloud,
      transparent: true,
      depthWrite: false,
      opacity,
      rotation: tilt,
      color: base,
    })
    const o = new T.Sprite(mat)
    o.userData.threeRTEffect = true
    o.scale.set(w, height, 1)
    parent.add(o)
    o.position.copy(floor(s, h, z))
    clouds.push({ o, z, opacity, tilt, drift: 0.42 + random() * 0.57 })
  }
  const bank = (s, h, z, w, a) => {
    const bright = 0xffedda,
      shade = 0x92a7bc
    const strength = 0.49 + random() * 0.27
    cloud(s, h, z, w, w * (0.33 + random() * 0.16), a, strength, bright, false)
    cloud(s + w * 0.12, h - 16, z + 34, w * 0.52, w * 0.24, a + 0.29, strength * 0.55, shade, false)
    cloud(s, h, z + 12, w * 1.22, w * 0.69, a, 0.22, shade, true)
  }
  for (let i = 0; i < (quality ? 30 : 18); i++) {
    const a = random() * tau,
      z = random() * 3520 - 1510
    if (z > 250 && z < 1100 && Math.cos(a) > 0.56) continue
    bank(a * 400, 83 + random() * 157, z, 98 + random() * 260, a + random() * 0.53 - 0.26)
  }
  bank(-192, 124, 512, 347, -0.31)
  bank(153, 105, 420, 278, 0.17)
  bank(90, 86, 323, 181, 0.29)
  bank(562, 148, 210, 264, 1.28)
  bank(-415, 211, 808, 294, -0.85)
  bank(923, 96, 447, 227, 2.27)
  bank(-837, 114, 360, 314, -1.92)
  const sources = []
  for (const z of [-1000, 0, 1000]) {
    const pos = V(0, 0, z),
      sun = new T.Group()
    sun.position.copy(pos)
    parent.add(sun)
    const orb = mesh(sun, new T.SphereGeometry(10, 48, 32), light(0xffe1a1, 22, { fog: false }))
    orb.castShadow = false
    halo(sun, 0xffdba6, 1.55, 241, V())
    halo(sun, 0xffad67, 0.49, 820, V())
    const key = new T.PointLight(0xffc284, 590000, 1910, 2)
    key.castShadow = true
    sun.add(key)
    sources.push({ orb, key, sun })
  }
  const fill = new T.HemisphereLight(0xa0cfff, 0x798ebb, 1.04)
  parent.add(fill)
  return (time, night, camera, roll) => {
    sources.forEach(({ key, orb, sun }, i) => {
      const phase = clamp((time - 30.2 - i * 1.4) / 1.35, 0, 1)
      const dim = phase * phase * (3 - 2 * phase)
      key.intensity = 590000 * (1 - dim * 0.993)
      orb.material.color
        .set(0xffe7aa)
        .lerp(new T.Color(0x182838), dim)
        .multiplyScalar(21 - 20 * dim)
      for (const s of sun.children) if (s.isSprite) s.material.opacity = 1 - dim
    })
    fill.intensity = 1.04 - 0.75 * night
    for (const { o, z, opacity, tilt, drift } of clouds) {
      o.position.z = z + time * drift
      const d = camera.position.distanceTo(o.position)
      o.material.opacity = opacity * clamp((d - 34) / 118, 0, 1) * (1 - 0.77 * night)
      o.material.rotation = tilt - roll
    }
  }
}
