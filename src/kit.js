import * as T from 'three/webgpu'

export const tau = Math.PI * 2,
  R = 400,
  length = 4500,
  spin = Math.sqrt(9.81 / (R * 10))
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export const clamp = T.MathUtils.clamp
export function rng(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
// s is arc length on the floor. Local +Y is always "up", towards the cylinder axis.
export function floor(s, h, z) {
  const a = s / R
  return V(Math.sin(a) * (R - h), -Math.cos(a) * (R - h), z)
}
export function mesh(parent, geometry, material, pos = V()) {
  const obj = new T.Mesh(geometry, material)
  obj.position.copy(pos)
  obj.castShadow = obj.receiveShadow = !!material.isMeshStandardMaterial
  parent.add(obj)
  return obj
}
export const alloy = (color, metalness = 0.35, roughness = 0.55, extra = {}) =>
  new T.MeshStandardMaterial({ color, metalness, roughness, ...extra })
export const light = (color, power = 1, options = {}) =>
  new T.MeshBasicMaterial({
    color: new T.Color(color).multiplyScalar(power),
    ...options,
  })
export const cube = new T.BoxGeometry()
export const oct = new T.CylinderGeometry(0.5, 0.5, 1, 8)
export const pin = new T.CylinderGeometry(0.5, 0.5, 1, 6)
export const ball = new T.SphereGeometry(0.5, 10, 7)
export function ring(parent, radius, z, thick, mat, arc = tau, angle = 0, segments = 160) {
  const o = mesh(parent, new T.TorusGeometry(radius, thick, 8, segments, arc), mat, V(0, 0, z))
  o.rotation.z = angle
  return o
}
const transform = new T.Object3D(),
  up = V(0, 1, 0)
export class Batch {
  groups = new Map()
  add(mat, pos, w, h, d, angle = 0, geo = cube, yaw = 0) {
    transform.position.copy(pos)
    if (typeof angle === 'number') transform.rotation.set(0, yaw, angle, 'ZYX')
    else transform.quaternion.copy(angle)
    transform.scale.set(w, h, d)
    transform.updateMatrix()
    const key = mat.id + ':' + geo.id
    if (!this.groups.has(key)) this.groups.set(key, { geo, mat, parts: [] })
    const parts = this.groups.get(key).parts
    transform.matrix.toArray(parts, parts.length)
  }
  block(mat, s, h, z, w, height, d, geo = cube, yaw = 0) {
    this.add(mat, floor(s, h, z), w, height, d, s / R, geo, yaw)
  }
  beam(mat, a, b, w, d = w, geo = cube) {
    const v = b.clone().sub(a),
      len = v.length()
    this.add(
      mat,
      a.clone().lerp(b, 0.5),
      w,
      len,
      d,
      new T.Quaternion().setFromUnitVectors(up, v.normalize()),
      geo,
    )
  }
  finish(parent) {
    let count = 0
    for (const { mat, geo, parts } of this.groups.values()) {
      const obj = new T.InstancedMesh(geo, mat, parts.length / 16)
      obj.instanceMatrix.array.set(parts)
      obj.castShadow = obj.receiveShadow = !!mat.isMeshStandardMaterial
      obj.computeBoundingSphere()
      parent.add(obj)
      count += obj.count
    }
    this.groups.clear()
    return count
  }
}
// CPU-generated maps also work without a DOM canvas in JavaScriptCore.
export function texture(w, h, pixel, srgb = true) {
  const bytes = new Uint8Array(w * h * 4)
  for (let y = 0, k = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const c = pixel(x, y)
      bytes[k++] = c[0]
      bytes[k++] = c[1]
      bytes[k++] = c[2]
      bytes[k++] = c[3] ?? 255
    }
  const t = new T.DataTexture(bytes, w, h)
  if (srgb) t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.generateMipmaps = true
  t.minFilter = T.LinearMipmapLinearFilter
  t.magFilter = T.LinearFilter
  t.anisotropy = 4
  t.needsUpdate = true
  return t
}
export function facade(style) {
  const random = rng(137 + style * 72),
    rows = [22, 46, 72, 108, 60, 36][style]
  const cols = [18, 22, 36, 28, 12, 30][style]
  const pane = [],
    base = []
  for (let y = 0; y < rows; y++) {
    const level = random(),
      warm = random() > 0.4
    let lit = false
    for (let x = 0; x < cols; x++) {
      if (random() < 0.45 || !x) lit = random() < level * 0.52
      const k = lit ? 110 + random() * 144 : random() * 45
      const tint = warm ? [1, 0.705, 0.4] : [0.41, 0.75, 1]
      pane.push(tint.map((f) => f * k))
      const b = 26 + random() * 25 + level * 19
      base.push([b * 0.7, b * 0.85, b])
    }
  }
  function paint(emission) {
    return texture(cols * 8, rows * 8, (x, y) => {
      const c = Math.floor(x / 8),
        row = Math.floor(y / 8),
        i = row * cols + c
      const rib = x % 8 === 0 || (style % 2 === 1 && x % 32 < 3)
      const band = y % 8 < 2 || y % 128 < 6
      if (rib || band) return emission ? [0, 0, 0] : rib ? [101, 110, 114] : [50, 53, 59]
      if (!emission) return base[i]
      return pane[i].map((v) => v * (y % 8 === 7 ? 0.68 : 1))
    })
  }
  return alloy(0xffffff, 0.42, 0.26, {
    map: paint(false),
    emissiveMap: paint(true),
    emissive: 0xfff4df,
    emissiveIntensity: [0.63, 0.78, 0.62, 0.76, 0.65, 0.5][style],
  })
}
let haloMap
export function halo(parent, color, power, size, pos, falloff = 1) {
  haloMap ??= texture(256, 256, (x, y) => {
    const r = Math.hypot(x - 127.5, y - 127.5) / 128
    return [255, 255, 255, Math.round(255 * Math.max(0, 1 / (1 + r * r * 80) - 1 / 81))]
  })
  const m = new T.SpriteMaterial({
    map: haloMap,
    color: new T.Color(color).multiplyScalar(power),
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    opacity: falloff,
    fog: false,
  })
  const o = new T.Sprite(m)
  o.userData.threeRTEffect = true
  o.position.copy(pos)
  o.scale.set(size, size, 1)
  parent.add(o)
  return o
}
