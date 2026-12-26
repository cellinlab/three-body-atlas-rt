import * as T from 'three/webgpu'
import { V, mesh, light, halo, clamp } from './kit.js'

export function atmosphere(parent) {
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
  return (time, night) => {
    sources.forEach(({ key, orb, sun }, i) => {
      const phase = clamp((time - 37.4 - i * 1.4) / 1.35, 0, 1)
      const dim = phase * phase * (3 - 2 * phase)
      key.intensity = 590000 * (1 - dim * 0.993)
      orb.material.color
        .set(0xffe7aa)
        .lerp(new T.Color(0x182838), dim)
        .multiplyScalar(21 - 20 * dim)
      for (const s of sun.children) if (s.isSprite) s.material.opacity = 1 - dim
    })
    fill.intensity = 1.04 - 0.75 * night
  }
}
