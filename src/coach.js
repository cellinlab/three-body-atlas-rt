import * as T from 'three/webgpu'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { V, Batch, alloy, light, cube, tau, pin } from './kit.js'
import { tile } from './materials.js'

export function cityBus(maps) {
  const coach = new T.Group(),
    b = new Batch()
  const trim = alloy(0x88949d, 0.72, 0.31),
    gaskets = alloy(0x13171e, 0.08, 0.77)
  const ivory = alloy(0xd9d1bb, 0.32, 0.36, { map: maps.panels })
  const enamel = alloy(0xb4522b, 0.34, 0.28)
  const glass = alloy(0x1d3444, 0.38, 0.16)
  const lamp = light(0xff3717, 4.5),
    beam = light(0xd5eaff, 5),
    mark = light(0xffac54, 2.4)
  const radius = new RoundedBoxGeometry(1, 1, 1, 3, 0.115),
    tyre = new T.CylinderGeometry(0.5, 0.5, 1, 28)
  const part = (mat, x, y, z, w, h, d, geo = cube) => b.add(mat, V(x, y, z), w, h, d, 0, geo)
  function cabin(map) {
    return alloy(0x8a98a3, 0.32, 0.22, { map, emissiveMap: map, emissive: 0xffe7cd, emissiveIntensity: 1.27 })
  }
  const windows = cabin(tile(maps.bus, 1, 0.84, 0, 0.08))
  const rear = cabin(tile(maps.bus, 0.244, 0.82, 0.378, 0.09))
  part(gaskets, 0, 0.056, 0, 0.203, 0.056, 1.11, radius)
  part(enamel, 0, 0.119, 0, 0.257, 0.137, 1.23, radius)
  part(glass, 0, 0.222, 0, 0.259, 0.168, 1.226, radius)
  part(ivory, 0, 0.304, 0, 0.26, 0.039, 1.223, radius)
  part(ivory, 0, 0.332, 0.024, 0.185, 0.029, 0.91, radius)
  for (let i = 0; i < 32; i++) part(gaskets, 0, 0.347, 0.115 + i * 0.01, 0.142, 0.006, 0.005)
  part(ivory, 0, 0.102, 0.611, 0.235, 0.098, 0.016, radius)
  part(gaskets, 0, 0.059, 0.612, 0.249, 0.028, 0.029, radius)
  part(gaskets, 0, 0.222, 0.61, 0.226, 0.134, 0.01, radius)
  part(rear, 0, 0.211, 0.617, 0.213, 0.096, 0.003)
  part(mark, 0, 0.303, 0.613, 0.087, 0.003, 0.003)
  part(gaskets, 0, 0.117, 0.62, 0.143, 0.045, 0.004)
  for (let j = 0; j < 8; j++) part(trim, 0, 0.098 + j * 0.0054, 0.623, 0.138, 0.0019, 0.004)
  part(gaskets, 0, 0.074, 0.622, 0.051, 0.019, 0.006)
  part(mark, 0, 0.074, 0.626, 0.043, 0.011, 0.001)
  // Route 08, amber destination display and a small fleet plate.
  const dots = (glyph, left, y, z, pitch, mat) => {
    glyph.forEach((row, j) =>
      [...row].forEach((bit, i) => {
        if (bit === '1') part(mat, left + i * pitch, y - j * pitch, z, pitch * 0.76, pitch * 0.77, 0.001)
      }),
    )
  }
  dots(['1110111', '1010101', '1010111', '1010101', '1110111'], -0.012, 0.282, 0.618, 0.004, mark)
  dots(
    ['111010111101', '101010100101', '101010111101', '101010101001', '111010111001'],
    -0.009,
    0.077,
    0.627,
    0.0016,
    gaskets,
  )
  for (const side of [-1, 1]) {
    const edge = side * 0.13
    part(windows, edge, 0.217, 0, 0.002, 0.133, 1.116)
    part(ivory, edge, 0.133, 0, 0.002, 0.023, 1.132)
    part(trim, edge, 0.118, 0, 0.003, 0.004, 1.136)
    for (let k = -4; k <= 4; k++) {
      const z = k * 0.1396
      part(gaskets, edge, 0.218, z, 0.005, 0.135, 0.005)
      part(gaskets, edge, 0.088, z, 0.003, 0.062, 0.0015)
      part(mark, edge, 0.076, z + 0.018, 0.004, 0.004, 0.012)
    }
    for (const z of [-0.484, 0.064]) {
      part(gaskets, edge * 1.02, 0.097, z, 0.006, 0.104, 0.126)
      part(glass, edge * 1.03, 0.101, z, 0.006, 0.086, 0.117)
      part(gaskets, edge * 1.05, 0.163, z, 0.004, 0.222, 0.006)
    }
    part(gaskets, side * 0.104, 0.109, 0.619, 0.029, 0.088, 0.011, radius)
    for (let j = 0; j < 3; j++) part(lamp, side * 0.104, 0.089 + 0.009 * j, 0.626, 0.019, 0.004, 0.005)
    part(lamp, side * 0.104, 0.135, 0.624, 0.019, 0.022, 0.006, radius)
    part(lamp, side * 0.101, 0.298, 0.611, 0.019, 0.008, 0.004)
    part(beam, side * 0.092, 0.087, -0.613, 0.045, 0.013, 0.011, radius)
    b.beam(trim, V(edge, 0.282, -0.537), V(side * 0.16, 0.267, -0.605), 0.005)
    part(gaskets, side * 0.161, 0.245, -0.604, 0.021, 0.043, 0.017, radius)
    for (const z of [-0.385, 0.379]) {
      const disc = (m, x, r, d) => b.add(m, V(x * side, 0.052, z), r, d, r, Math.PI / 2, tyre)
      disc(gaskets, 0.117, 0.116, 0.035)
      disc(trim, 0.134, 0.072, 0.006)
      disc(gaskets, 0.137, 0.055, 0.003)
      disc(trim, 0.139, 0.031, 0.004)
      for (let j = 0; j < 10; j++) {
        const a = (j * tau) / 10
        b.add(
          trim,
          V(side * 0.14, 0.052 + 0.021 * Math.cos(a), z + 0.021 * Math.sin(a)),
          0.004,
          0.003,
          0.004,
          Math.PI / 2,
          pin,
        )
      }
    }
  }
  b.finish(coach)
  return coach
}
