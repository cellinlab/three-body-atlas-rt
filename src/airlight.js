import * as T from 'three/webgpu'
import {
  Fn,
  Loop,
  If,
  Break,
  float,
  texture3D,
  uniform,
  uv,
  vec2,
  vec3,
  vec4,
  texture as tex2,
} from 'three/tsl'
import { rng, V, texture } from './kit.js'

// Tileable 3D fractal noise. The RGB channels carry the density field,
// a look-up towards the light, and small turbulent details for edge erosion.
export function weather(size = 96) {
  const rand = rng(135865)
  const n = size ** 3,
    data = new Uint8Array(n * 4),
    sum = new Float32Array(n)
  for (let level = 0; level < 5; level++) {
    const f = 4 << level,
      values = Float32Array.from({ length: f ** 3 }, rand)
    const indices = Array.from({ length: size }, (_, i) => {
      const x = (f * i) / size,
        a = Math.floor(x),
        t = x - a
      return [a, (a + 1) % f, t * t * (3 - 2 * t)]
    })
    const scale = [0.51, 0.275, 0.14, 0.078, 0.043][level]
    for (let z = 0, k = 0; z < size; z++) {
      const [a, b, w] = indices[z]
      for (let y = 0; y < size; y++) {
        const [c, d, v] = indices[y],
          p = f * (a * f + c),
          q = f * (a * f + d),
          r = f * (b * f + c),
          s = f * (b * f + d)
        for (let x = 0; x < size; x++, k++) {
          const [i, j, u] = indices[x]
          const bottom =
            (1 - v) * ((1 - u) * values[p + i] + u * values[p + j]) +
            v * ((1 - u) * values[q + i] + u * values[q + j])
          const top =
            (1 - v) * ((1 - u) * values[r + i] + u * values[r + j]) +
            v * ((1 - u) * values[s + i] + u * values[s + j])
          sum[k] += scale * (bottom * (1 - w) + top * w)
          if (level === 3) data[4 * k + 2] = Math.round(255 * (bottom * (1 - w) + top * w))
        }
      }
    }
  }
  for (let z = 0, k = 0; z < size; z++)
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++, k++) {
        const above = (j) => sum[(((z + size - j) % size) * size + ((y + j) % size)) * size + x]
        data[4 * k] = Math.min(255, Math.round(sum[k] * 244))
        data[4 * k + 1] = Math.min(
          255,
          Math.round(244 * (0.51 * above(2) + 0.32 * above(5) + 0.17 * above(9))),
        )
        data[4 * k + 3] = 255
      }
  const map = new T.Data3DTexture(data, size, size, size)
  map.format = T.RGBAFormat
  map.wrapR = map.wrapS = map.wrapT = T.RepeatWrapping
  map.minFilter = map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

import { banks, cloudFloor, cloudTop, origin as bounds, extent } from './cumulus.js'
export { cloudFloor, cloudTop }
// Trace the interval inside the weather layer, ending at the first solid surface.
// Light and extinction are accumulated front to back in linear HDR.
export function airlight(distance, level, film) {
  const origin = uniform(V()),
    right = uniform(V()),
    up = uniform(V()),
    forward = uniform(V())
  const clock = uniform(0),
    enabled = uniform(1),
    sun = uniform(1)
  const seed = rng(371)
  const dither = texture(256, 256, () => [seed() * 255, 0, 0], false)
  const field = weather(level ? 96 : 64)
  const shapes = banks(level)
  const steps = film ? 126 : level === 0 ? 35 : 64
  const march = Fn(() => {
    const ray = forward.add(right.mul(uv().x.sub(0.5))).sub(up.mul(uv().y.sub(0.5)))
    const dir = ray.normalize().toVar()
    const dy = dir.y.abs().lessThan(0.0001).select(float(0.0001), dir.y)
    const a = float(cloudFloor).sub(origin.y).div(dy)
    const b = float(cloudTop).sub(origin.y).div(dy)
    const entry = a.min(b).max(0).toVar()
    const stop = a.max(b).min(distance.mul(ray.length())).min(1030).toVar()
    const radiance = vec3(0).toVar(),
      trans = float(1).toVar()
    const jitter = tex2(dither, uv().mul(vec2(11, 5)))
      .level(0)
      .r.toVar()
    If(stop.greaterThan(entry).and(enabled.greaterThan(0.5)), () => {
      // Chord through the bounded bank, with distance-guided skips in empty air.
      const stride = stop
        .sub(entry)
        .div(steps)
        .min(film ? 1.36 : 3.8)
        .toVar()
      const t = entry.add(jitter.mul(stride)).toVar()
      const L = vec3(0, 0.66, -0.75)
      const forwardLight = dir.dot(L).max(0).pow(6).toVar()
      const flow = clock.sub(23.5)
      const base = vec3(...bounds)
      const scale = vec3(...extent)
      Loop(steps, () => {
        If(trans.lessThan(0.002).or(t.greaterThanEqual(stop)), () => {
          Break()
        })
        const pos = t.add(jitter.sub(0.5).mul(stride).mul(1.04)).max(entry)
        const p = origin.add(dir.mul(pos)).toVar()
        const wind = p.add(vec3(flow.mul(0.86), flow.mul(-2.52), flow.mul(0.46))).toVar()
        const roll = texture3D(field, wind.div(165)).level(0).rgb.sub(0.5).toVar()
        const squash = p.x.abs().sub(32).mul(0.012).saturate()
        const spin = roll.z.mul(1.9)
        const q = p
          .mul(vec3(squash.mul(-0.21).add(1), 1, 1))
          .add(vec3(0, p.x.mul(-0.13), 0))
          .add(vec3(spin.sin(), spin.cos().sub(0.85), roll.x).mul(10))
          .add(vec3(roll.z, roll.x, roll.y).mul(vec3(13, 31, 26)))
          .add(vec3(flow.mul(0.45), flow.mul(-0.59), flow.mul(0.23)))
          .toVar()
        const bank = texture3D(shapes, q.sub(base).div(scale)).level(0).toVar()
        const inside = bank.r.sub(0.502).mul(51).toVar()
        // Deform the edge in a rising curl. Small scales move faster than the column.
        const offset = vec3(0, flow.mul(-1.92), flow.mul(1.04))
        const noise = texture3D(field, wind.zxy.div(121)).level(0).toVar()
        const detail = texture3D(field, wind.add(offset).div(43).add(roll.mul(0.146)))
          .level(0)
          .toVar()
        const fine = texture3D(field, wind.add(offset.mul(1.32)).yzx.div(15))
          .level(0)
          .toVar()
        const erosion = noise.r
          .sub(0.51)
          .mul(26)
          .add(detail.r.sub(0.52).mul(10))
          .add(fine.r.sub(0.52).mul(4.3))
          .add(fine.b.sub(0.5).mul(0.72))
          .toVar()
        const depth = inside.add(erosion).toVar()
        const amount = depth.add(1.9).mul(0.23).saturate().toVar()
        const sky = bank.b.mul(-5.8).exp().toVar()
        const lightDepth = bank.g
          .mul(9)
          .add(noise.g.sub(noise.r).mul(3.7))
          .add(detail.g.sub(detail.r).mul(1.85))
          .add(erosion.mul(0.091))
          .max(0)
        const shadow = lightDepth.negate().exp().toVar()
        const shell = depth.max(0).mul(-0.22).exp().toVar()
        const ambient = vec3(0.045, 0.067, 0.105).add(vec3(0.155, 0.201, 0.293).mul(sky))
        const direct = shadow.mul(shell.mul(0.62).add(0.33)).mul(forwardLight.mul(1.85).add(1.03))
        const scatter = ambient.add(vec3(1, 0.748, 0.49).mul(direct)).mul(sun)
        const skip = inside.negate().sub(4).mul(jitter.mul(0.14).add(0.58))
        const walk = stride.max(skip).min(stop.sub(t)).toVar()
        const coverage = amount.mul(walk).mul(-0.28).exp().oneMinus().toVar()
        radiance.addAssign(scatter.mul(trans).mul(coverage))
        trans.mulAssign(coverage.oneMinus())
        t.addAssign(walk)
      })
    })
    // A distant bank catches warm grazing light behind the hanging spires.
    // The ascending camera sees the near layer first, then this upper one.
    const dz = dir.z.negate().max(0.0001)
    const near = origin.z.add(14).div(dz).max(0).toVar()
    const far = origin.z.add(337).div(dz).min(distance.mul(ray.length())).min(1220).toVar()
    If(
      far
        .greaterThan(near)
        .and(enabled.greaterThan(0.5))
        .and(trans.greaterThan(0.015))
        .and(dir.z.lessThan(-0.04)),
      () => {
        const count = film ? 52 : level ? 26 : 15
        const step = far.sub(near).div(count).toVar()
        const t = near.add(jitter.mul(step)).toVar()
        Loop(count, () => {
          If(trans.lessThan(0.002), () => {
            Break()
          })
          const p = origin.add(dir.mul(t)).toVar()
          const q = p.add(vec3(clock.mul(-0.56), 0, clock.mul(0.6)))
          const n = texture3D(field, q.div(162)).level(0).toVar()
          const fine = texture3D(field, q.yzx.div(56)).level(0).r
          // An inverted cloud deck above the far districts. Its illuminated
          // crests face down toward the artificial sun at the axis.
          const coords = vec3(p.x.mul(0.55).add(410), float(412).sub(p.y), p.z.mul(-2.19).sub(8))
          const layer = texture3D(shapes, coords.add(n.brg.sub(0.52).mul(33)).div(vec3(...extent)))
            .level(0)
            .toVar()
          const depth = layer.r.sub(0.5).mul(51).add(n.r.sub(0.52).mul(34)).add(fine.sub(0.5).mul(17))
          const cover = depth.add(3).mul(0.076).saturate().mul(step).mul(-0.158).exp().oneMinus().toVar()
          const rim = layer.g.mul(-5).exp().mul(n.g.oneMinus().add(0.24))
          const lit = vec3(0.075, 0.107, 0.156)
            .add(vec3(0.65, 0.365, 0.19).mul(rim))
            .mul(sun)
          radiance.addAssign(lit.mul(cover).mul(trans))
          trans.mulAssign(cover.oneMinus())
          t.addAssign(step)
        })
      },
    )
    return vec4(radiance, trans)
  })
  return {
    layer: march(),
    update(camera, d) {
      const f = 2 * Math.tan((camera.fov * Math.PI) / 360),
        m = camera.matrixWorld
      origin.value.copy(camera.position)
      forward.value.setFromMatrixColumn(m, 2).negate()
      right.value.setFromMatrixColumn(m, 0).multiplyScalar(f * camera.aspect)
      up.value.setFromMatrixColumn(m, 1).multiplyScalar(f)
      clock.value = d.time
      enabled.value = d.exterior ? 0 : 1
      sun.value = 1 - d.night * 0.91
    },
  }
}
