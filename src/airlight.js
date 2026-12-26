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
        data[4 * k + 1] = Math.min(255, Math.round(244 * (0.51 * above(2) + 0.32 * above(5) + 0.17 * above(9))))
        data[4 * k + 3] = 255
      }
  const map = new T.Data3DTexture(data, size, size, size)
  map.format = T.RGBAFormat
  map.wrapR = map.wrapS = map.wrapT = T.RepeatWrapping
  map.minFilter = map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

export const cloudFloor = -324,
  cloudTop = -65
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
  const steps = film ? 58 : level === 0 ? 19 : 32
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
      const stride = stop.sub(entry).div(steps).min(16).toVar()
      const t = entry.add(jitter.mul(0.8).add(0.1).mul(stride)).toVar()
      const forwardLight = dir
        .dot(vec3(-0.11, 0.64, -0.76))
        .max(0)
        .pow(7)
      Loop(steps, () => {
        If(trans.lessThan(0.012), () => {
          Break()
        })
        const p = origin.add(dir.mul(t)).toVar()
        const local = p.add(vec3(clock.mul(0.68), 0, clock.mul(-0.43))).toVar()
        const noise = texture3D(field, local.div(208)).level(0).toVar()
        const detail = texture3D(field, local.zxy.div(62)).level(0).toVar()
        // Higher windward shoulders on both sides of the flight corridor.
        const shoulder = p.x.abs().sub(18).mul(0.011).saturate().toVar()
        const top = shoulder.mul(152).sub(218).add(noise.b.sub(0.5).mul(18))
        const h = p.y.sub(cloudFloor).div(top.sub(cloudFloor)).saturate().toVar()
        const falloff = h.mul(h.oneMinus()).mul(4).max(0)
        const core = p.xz.sub(vec2(-6, 502)).length().mul(-0.016).exp()
        const wisp = texture3D(field, local.yzx.div(24)).level(0).toVar()
        const profile = noise.r
          .mul(0.74)
          .add(detail.r.mul(0.41))
          .add(core.mul(0.175))
          .add(wisp.r.mul(0.216))
          .sub(1.006)
          .add(falloff.mul(0.342))
          .sub(detail.b.mul(0.085))
          .add(shoulder.mul(0.075))
          .max(0)
        const amount = profile.mul(4.75).saturate().mul(falloff).mul(t.mul(0.001).oneMinus().saturate()).toVar()
        const shadow = noise.g
          .mul(0.66)
          .add(detail.g.mul(0.27))
          .add(wisp.g.mul(0.16))
          .sub(0.335)
          .max(0)
          .mul(h.oneMinus().add(0.14))
          .mul(-12.5)
          .exp()
        const lit = shadow.mul(0.78).add(h.mul(0.095)).mul(amount.mul(0.47).oneMinus())
        const scatter = vec3(0.028, 0.05, 0.091)
          .add(vec3(0.072, 0.088, 0.113).mul(h))
          .add(vec3(1, 0.785, 0.592).mul(lit).mul(forwardLight.mul(2.45).add(0.98)))
          .mul(sun)
        const coverage = amount.mul(stride).mul(-0.145).exp().oneMinus().toVar()
        radiance.addAssign(scatter.mul(trans).mul(coverage))
        trans.mulAssign(coverage.oneMinus())
        t.addAssign(stride)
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
        const count = film ? 29 : level ? 17 : 10
        const step = far.sub(near).div(count).toVar()
        const t = near.add(jitter.mul(step)).toVar()
        Loop(count, () => {
          const p = origin.add(dir.mul(t)).toVar()
          const q = p.add(vec3(clock.mul(-0.56), 0, clock.mul(0.6)))
          const n = texture3D(field, q.div(315)).level(0).toVar()
          const fine = texture3D(field, q.yzx.div(84)).level(0).r
          const profile = p.y
            .sub(194)
            .abs()
            .div(127)
            .oneMinus()
            .saturate()
            .mul(p.z.add(175).abs().div(161).oneMinus().saturate())
          const wet = n.r.mul(0.73).add(fine.mul(0.27)).add(profile.mul(0.45)).sub(0.597).max(0)
          const cover = wet.mul(step).mul(profile).mul(-0.086).exp().oneMinus().toVar()
          const rim = n.g.mul(0.85).oneMinus()
          const lit = vec3(0.133, 0.148, 0.19)
            .add(vec3(0.48, 0.236, 0.096).mul(rim))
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
