import { reflector, texture as tex, vec2, normalWorld, cameraPosition, positionWorld } from 'three/tsl'
import * as T from 'three/webgpu'
import { R, V, tau, rng, texture, alloy, mesh, floor } from './kit.js'
import { bank, waterLevel, antipode } from './channel.js'

// Periodic spectral slope field. The long crests follow the flow, and the
// shorter capillary waves break them up. UVs follow the current through the bend.
function ripples() {
  const rand = rng(31411)
  const size = 512
  const slopes = new Float32Array(size * size * 2)
  for (let j = 0; j < 46; j++) {
    const n = 3 + j * j * 0.074
    const a = (rand() - 0.5) * 2.51 + 0.15
    const ix = Math.round(n * Math.cos(a)),
      iy = Math.round(n * Math.sin(a))
    const phase = tau * rand(),
      amp = 5.4 / (1 + 0.021 * n)
    const lut = Float32Array.from({ length: size }, (_, i) => Math.cos((i / size) * tau + phase) * amp)
    for (let y = 0, k = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const slope = lut[(ix * x + iy * y) & 511]
        slopes[k++] += (slope * ix) / n
        slopes[k++] += (slope * iy) / n
      }
  }
  return texture(
    size,
    size,
    (x, y) => {
      const k = 2 * (size * y + x)
      return [128 + slopes[k], 128 + slopes[k + 1], 254]
    },
    false,
  )
}
// Approximate the curved channel around the viewer with its local tangent
// in the browser. ThreeRT traces the actual mesh, including offscreen banks.
function planarReflection(water, map, quality) {
  const mirror = reflector({ resolutionScale: quality ? 0.66 : 0.4, bounces: false })
  const delta = tex(map).xy.sub(0.5)
  const view = cameraPosition.sub(positionWorld).normalize()
  const grazing = view.dot(normalWorld).abs().oneMinus().pow(4)
  mirror.uvNode = mirror.uvNode.add(delta.yx.mul(vec2(0.041, 0.23)))
  const material = new T.MeshStandardNodeMaterial()
  material.color.set(0x1f4352)
  material.metalness = 0.55
  material.roughness = 0.245
  material.normalMap = map
  material.normalScale.set(0.14, 0.13)
  material.emissiveNode = mirror.rgb.mul(grazing.mul(0.6).add(0.24))
  const flat = water.material
  water.add(mirror.target)
  const zAxis = V(0, 0, 1)
  return (camera) => {
    const x = Math.atan2(-camera.position.x, camera.position.y)
    const normal = V(Math.sin(x), -Math.cos(x), 0)
    const alt = R - Math.hypot(camera.position.x, camera.position.y)
    water.material = alt < 175 && Math.abs(x) < 1.97 ? material : flat
    mirror.target.position.copy(normal).multiplyScalar(waterLevel - R)
    mirror.target.quaternion.setFromUnitVectors(zAxis, normal)
    mirror.target.updateMatrixWorld()
  }
}

// Two oblique travelling waves use arc distance, not wall clock, so a
// paused or scrubbed frame has exactly the same wave crests in a render.
export function wave(x, z, t) {
  return 0.009 * Math.sin(1.91 * x + 0.56 * z + 2.14 * t) + 0.0038 * Math.sin(2.46 * x - 1.76 * z + 2.69 * t)
}
export function riverSurface(city, native, quality) {
  const normal = ripples()
  const surface = alloy(0x81a2b8, 0.9, 0.029, {
    normalMap: normal,
    normalScale: new T.Vector2(0.059, 0.097),
    emissive: 0x092130,
    emissiveIntensity: 0.51,
  })
  const v = [],
    tex = [],
    idx = []
  const sections = 32
  const rows = []
  const spans = [
    [-800, -85, 2],
    [-85, 170, 0.25],
    [170, 802, 2],
  ]
  for (const [left, right, step] of spans)
    for (let x = left; x < right; x += step) {
      const i = v.length / (3 * (sections + 1)),
        a = bank(x, -1),
        c = bank(x, 1)
      if (x >= -85 && x <= 170)
        rows.push({
          x,
          idx: v.length / 3,
          fade: Math.min(1, (x + 85) / 24, (170 - x) / 24),
          sin: Math.sin(x / R),
          cos: Math.cos(x / R),
        })
      for (let j = 0; j <= sections; j++) {
        const z = a + ((c - a) * j) / sections
        v.push(...floor(antipode + x, waterLevel, z).toArray())
        tex.push(x / 10.4, (z - (a + c) * 0.5) / 8.7)
        const k = i * (sections + 1) + j,
          prev = k - sections - 1
        if (i && j) idx.push(prev - 1, prev, k, prev - 1, k, k - 1)
      }
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(tex, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  const water = mesh(city, g, surface)
  water.name = 'Tidal reach'
  const reflect = native ? null : planarReflection(water, normal, quality)
  const pos = g.attributes.position,
    norms = g.attributes.normal
  pos.setUsage(T.DynamicDrawUsage)
  norms.setUsage(T.DynamicDrawUsage)
  const slopeX = V(),
    slopeZ = V(),
    local = V()
  let lastTime = -1,
    lastWeight = 0
  return (t, camera) => {
    reflect?.(camera)
    const weight = T.MathUtils.smoothstep(camera.position.y, 236, 283)
    if (t === lastTime && weight === lastWeight) return
    lastTime = t
    if (weight > 0 || lastWeight > 0) {
      lastWeight = weight
      const p = pos.array
      for (const row of rows) {
        for (let j = 0; j <= sections; j++) {
          const i = row.idx + j
          const r = R - waterLevel - weight * row.fade * wave(row.x, p[i * 3 + 2], t)
          p[i * 3] = -r * row.sin
          p[i * 3 + 1] = r * row.cos
        }
      }
      for (const row of rows) {
        for (let j = 0; j <= sections; j++) {
          const i = row.idx + j
          slopeX.fromArray(p, (i + sections + 1) * 3).sub(local.fromArray(p, (i - sections - 1) * 3))
          slopeZ
            .fromArray(p, (i + (j < sections ? 1 : 0)) * 3)
            .sub(local.fromArray(p, (i - (j > 0 ? 1 : 0)) * 3))
          local.crossVectors(slopeZ, slopeX).normalize()
          norms.setXYZ(i, local.x, local.y, local.z)
        }
      }
      pos.needsUpdate = norms.needsUpdate = true
    }
    normal.offset.set(t * 0.047, t * 0.011)
    normal.updateMatrix()
  }
}
