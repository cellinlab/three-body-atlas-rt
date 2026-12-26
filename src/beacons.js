import * as T from 'three/webgpu'
import { instancedBufferAttribute, cameraPosition, vec2, uv, uniform } from 'three/tsl'
import { rng, floor, R, tau } from './kit.js'
import { bank, antipode } from './channel.js'

// Photometric impostors pinned to roof corners and promenades. A narrow core
// and low shoulder give small emitters a finite footprint after downsampling.
// Depth testing still lets towers, ships and the clouds obscure them.
export function districtLights(city, quality) {
  const centers = [],
    colors = [],
    radii = []
  const rand = rng(7469)
  function point(s, h, z, power, hue, diameter) {
    const p = floor(s, h, z)
    centers.push(p.x, p.y, p.z)
    colors.push(power * hue[0], power * hue[1], power * hue[2])
    radii.push(diameter)
  }
  const amber = [1, 0.45, 0.14],
    white = [1, 0.82, 0.55],
    blue = [0.29, 0.64, 1],
    red = [1, 0.085, 0.035]
  function roof(s, h, z, w, d) {
    const block = 0.5 + 0.25 * Math.cos(0.021 * s + 0.006 * z) + 0.25 * Math.sin(0.038 * z - 0.009 * s)
    if (rand() > (0.22 + block * 0.76) * (quality ? 1 : 0.58) && h < 40) return
    const color = rand() < 0.23 ? blue : rand() < 0.47 ? white : amber
    const gain = (0.45 + rand() ** 3 * 3.7) * (0.55 + block)
    const u = w * 0.28,
      v = d * 0.28
    point(s - u, h + 0.3, z - v, gain, color, 0.006 + rand() * 0.008)
    if (h > 31 || rand() < 0.36) {
      point(s + u, h + 0.3, z + v, gain * 0.74, h > 42 ? red : color, 0.009)
      if (rand() < 0.65)
        for (let k = 0; k < 3; k++) point(s + u, h + 0.25, z - v + k * v * 0.56, gain * 0.55, color, 0.005)
    }
  }
  function install() {
    // Dots follow the curved waterfront and the actual transverse arterial rings.
    for (let x = -750; x <= 750; x += 1.55)
      for (const side of [-1, 1]) {
        if (rand() < 0.13) continue
        point(
          antipode + x,
          1.92,
          bank(x, side) + side * 1.75,
          1.1 + rand() * 2,
          side < 0 ? amber : white,
          0.0072,
        )
      }
    for (let j = -8; j <= 8; j++)
      if (j !== 1)
        for (let s = -R * Math.PI; s < Math.PI * R; s += 3.3) {
          if (rand() < 0.31) continue
          point(s, 2.06, j * 260 + 1.23, rand() + 0.68, j % 3 ? amber : white, 0.0062)
        }
    const attr = (list, n) =>
      instancedBufferAttribute(new T.InstancedBufferAttribute(new Float32Array(list), n), 'vec' + n)
    const position = attr(centers, 3),
      color = attr(colors, 3)
    const diameter = instancedBufferAttribute(
      new T.InstancedBufferAttribute(new Float32Array(radii), 1),
      'float',
    )
    const distance = cameraPosition.sub(position).length()
    const m = new T.SpriteNodeMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      depthTest: true,
    })
    const night = uniform(0)
    m.positionNode = position
    m.scaleNode = vec2(distance.mul(diameter).min(14))
    const r = uv().sub(0.5).length()
    const psf = r.mul(r).mul(-82).exp().add(r.mul(-7.8).exp().mul(0.29)).mul(r.mul(2).oneMinus().saturate())
    m.opacityNode = psf.mul(distance.smoothstep(72, 225)).mul(night.mul(1.28).add(0.39))
    m.colorNode = color
    const batch = new T.Sprite(m)
    batch.name = 'Occupied districts'
    batch.count = radii.length
    batch.frustumCulled = false
    batch.userData.threeRTEffect = true
    city.add(batch)
    return (value) => {
      night.value = value
    }
  }
  return { roof, install }
}
