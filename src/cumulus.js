import * as T from 'three/webgpu'
import { rng } from './kit.js'

// A bounded, signed-distance field for the large convective towers. Store
// sunlight and skylight depth beside it so even the mobile pass self-shadows.
export const cloudFloor = -324,
  cloudTop = -32
export const origin = [-400, cloudFloor, 0],
  extent = [800, cloudTop - cloudFloor, 740]
export function banks(quality = 1) {
  const rand = rng(195109)
  const nx = [120, 192, 256][quality],
    ny = Math.round(nx * 0.408),
    nz = Math.round(nx * 0.94)
  const [dx, dy, dz] = extent.map((n, i) => n / [nx, ny, nz][i])
  const n = nx * ny * nz,
    field = new Float32Array(n).fill(-30)
  // Each rising column has progressively smaller buoyant lobes.
  function billow(x, y, z, rx, ry, rz, levels) {
    const radius = Math.min(rx, ry, rz)
    const k = Math.min(6, radius * 0.32),
      margin = 9
    const spans = [x, y, z].map((v, i) => {
      const half = [rx, ry, rz][i] * (1 + margin / radius)
      const s = [dx, dy, dz][i]
      return [
        Math.max(0, Math.floor((v - origin[i] - half) / s)),
        Math.min([nx, ny, nz][i], Math.ceil((v - origin[i] + half) / s)),
      ]
    })
    const [[x0, x1], [y0, y1], [z0, z1]] = spans
    for (let j = z0; j < z1; j++) {
      const zz = (((j + 0.5) * dz - z) / rz) ** 2
      for (let i = y0; i < y1; i++) {
        const yz = zz + (((i + 0.5) * dy + cloudFloor - y) / ry) ** 2
        let a = (j * ny + i) * nx + x0
        for (let u = x0; u < x1; u++, a++) {
          const v = (1 - Math.sqrt(yz + (((u + 0.5) * dx - 400 - x) / rx) ** 2)) * radius
          const prev = field[a],
            h = Math.max(0, k - Math.abs(prev - v))
          field[a] = Math.max(prev, v) + (h * h) / (4 * k)
        }
      }
    }
    if (!levels) return
    const count = levels === 2 ? 14 : 7
    for (let j = 0; j < count; j++) {
      const az = (j + rand() * 0.75) * 2.4,
        rise = rand() * 1.51 - 0.55
      const f = 0.2 + rand() * 0.24,
        r = 0.97 - f * 0.45
      const width = r * Math.sqrt(1 - rise * rise)
      billow(
        x + rx * width * Math.cos(az),
        y + ry * rise * r,
        z + rz * width * Math.sin(az),
        rx * f,
        ry * f * (0.84 + rand() * 0.48),
        rz * f,
        levels - 1,
      )
    }
  }
  // A dense, short updraft intersects the path. Separate shoulders keep
  // their own crests when viewed over the top of the central cloud.
  billow(5, -233, 493, 43, 38, 47, 1)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const x = side * (99 + rand() * 194)
      const z = 102 + i * 62
      billow(x, -245 + rand() * 40, z, 47 + rand() * 36, 34 + rand() * 27, 56 + rand() * 20, 2)
    }
    for (let i = 0; i < 10; i++) {
      const z = 195 + rand() * 302,
        x = side * (145 + rand() * 127)
      billow(x, -166 - rand() * 38, z, 39 + rand() * 27, 44 + rand() * 33, 40 + rand() * 24, 2)
    }
  }
  for (const a of [
    [-125, -139, 392, 52, 65, 58],
    [161, -149, 370, 66, 67, 62],
    [-96, -202, 445, 49, 46, 48],
    [98, -201, 428, 46, 51, 44],
    [-211, -121, 246, 51, 50, 55],
    [215, -133, 288, 63, 63, 69],
  ])
    billow(...a, 2)
  for (const a of [
    [-29, -237, 473, 32, 33, 43],
    [-54, -232, 441, 36, 40, 44],
    [40, -241, 514, 40, 33, 37],
    [41, -239, 462, 24, 24, 26],
    [-23, -256, 516, 12, 15, 19],
    [-1, -254, 520, 14, 13, 12],
    [72, -207, 417, 32, 43, 26],
    [-92, -161, 376, 38, 39, 47],
  ])
    billow(...a, 2)
  const data = new Uint8Array(4 * n)
  // Integrate two optical columns through the grid, top down. The diagonal
  // column points toward the axial lamp, the vertical one supplies blue fill.
  const index = (x, y, z) => (z * ny + y) * nx + x
  const thickness = (i) => Math.min(1, Math.max(0, (field[i] + 3) / 7))
  for (let z = 0; z < nz; z++)
    for (let y = ny - 1; y >= 0; y--)
      for (let x = 0; x < nx; x++) {
        const i = index(x, y, z),
          o = i * 4
        const pad = Math.min(y, ny - 1 - y, x, nx - 1 - x, z, nz - 1 - z)
        field[i] = Math.min(field[i], (pad - 3) * dy)
        data[o] = Math.min(255, Math.max(0, 128 + field[i] * 5))
        const direct = y + 1 < ny && z > 0 ? data[index(x, y + 1, z - 1) * 4 + 1] : 0
        const diffuse = y + 1 < ny ? data[index(x, y + 1, z) * 4 + 2] : 0
        data[o + 1] = Math.min(255, direct + thickness(i) * Math.hypot(dy, dz) * 2.9)
        data[o + 2] = Math.min(255, diffuse + thickness(i) * dy * 1.74)
        data[o + 3] = 255
      }
  const map = new T.Data3DTexture(data, nx, ny, nz)
  map.format = T.RGBAFormat
  map.minFilter = map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}
